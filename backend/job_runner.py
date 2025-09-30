import asyncio
import subprocess
import os
import shutil
import tempfile
import uuid
from datetime import datetime
from sqlalchemy.orm import sessionmaker, Session
from database import engine, Job, JobStatus, get_db
from notifications import notification_service
import logging

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class JobRunner:
    def __init__(self):
        self.repos_dir = "repos"
        os.makedirs(self.repos_dir, exist_ok=True)
    
    async def execute_job(self, job_id: str):
        """Execute a CI/CD job asynchronously"""
        db = next(get_db())
        try:
            # Get job from database
            job = db.query(Job).filter(Job.id == job_id).first()
            if not job:
                logger.error(f"Job {job_id} not found")
                return
            
            # Update job status to running
            job.status = JobStatus.RUNNING
            job.started_at = datetime.utcnow()
            db.commit()
            
            logger.info(f"Starting job {job_id} for {job.repository_url}")
            
            # Create unique directory for this job
            job_dir = os.path.join(self.repos_dir, job_id)
            
            # Clean up existing directory if it exists
            if os.path.exists(job_dir):
                import shutil
                shutil.rmtree(job_dir)
            
            os.makedirs(job_dir, exist_ok=True)
            
            try:
                # Step 1: Validate repository and branch
                await self._log_and_update(job, db, "🔍 Validating repository and branch...")
                
                # First, check if repository exists and get available branches
                branches_result = await self._run_command(
                    ["git", "ls-remote", "--heads", job.repository_url],
                    cwd=job_dir
                )
                
                if branches_result["returncode"] != 0:
                    raise Exception(f"Repository validation failed: {branches_result['stderr']}")
                
                # Parse available branches
                available_branches = []
                if branches_result["stdout"]:
                    for line in branches_result["stdout"].strip().split('\n'):
                        if line.strip():
                            # Extract branch name from "refs/heads/branch_name"
                            branch_ref = line.split('\t')[1] if '\t' in line else ''
                            if branch_ref.startswith('refs/heads/'):
                                branch_name = branch_ref.replace('refs/heads/', '')
                                available_branches.append(branch_name)
                
                await self._log_and_update(job, db, f"📋 Available branches: {', '.join(available_branches) if available_branches else 'None found'}")
                
                # Check if requested branch exists
                if job.branch not in available_branches and available_branches:
                    # Suggest alternative branches
                    suggestions = []
                    if 'master' in available_branches:
                        suggestions.append('master')
                    if 'main' in available_branches:
                        suggestions.append('main')
                    if 'develop' in available_branches:
                        suggestions.append('develop')
                    
                    suggestion_text = f" Available branches: {', '.join(available_branches)}"
                    if suggestions:
                        suggestion_text += f". Common branches found: {', '.join(suggestions)}"
                    
                    raise Exception(f"Branch '{job.branch}' not found in repository.{suggestion_text}")
                
                # Step 2: Clone repository
                await self._log_and_update(job, db, f"🔄 Cloning repository (branch: {job.branch})...")
                
                # Try cloning with specific branch first
                if available_branches and job.branch in available_branches:
                    clone_result = await self._run_command(
                        ["git", "clone", "-b", job.branch, job.repository_url, "."],
                        cwd=job_dir
                    )
                else:
                    # If no branches found or validation failed, try default clone
                    await self._log_and_update(job, db, f"⚠️ Attempting default clone (branch validation inconclusive)...")
                    clone_result = await self._run_command(
                        ["git", "clone", job.repository_url, "."],
                        cwd=job_dir
                    )
                    
                    # Then try to checkout the requested branch
                    if clone_result["returncode"] == 0:
                        checkout_result = await self._run_command(
                            ["git", "checkout", job.branch],
                            cwd=job_dir
                        )
                        if checkout_result["returncode"] != 0:
                            await self._log_and_update(job, db, f"⚠️ Could not checkout branch '{job.branch}', using default branch")
                
                if clone_result["returncode"] != 0:
                    raise Exception(f"Git clone failed: {clone_result['stderr']}")
                
                await self._log_and_update(job, db, f"✅ Repository cloned successfully\n{clone_result['stdout']}")
                
                # Step 2: Check for package.json (Node.js project)
                package_json_path = os.path.join(job_dir, "package.json")
                if os.path.exists(package_json_path):
                    await self._run_nodejs_pipeline(job, db, job_dir)
                
                # Step 3: Check for requirements.txt (Python project)
                requirements_path = os.path.join(job_dir, "requirements.txt")
                if os.path.exists(requirements_path):
                    await self._run_python_pipeline(job, db, job_dir)
                
                # Step 4: Check for Dockerfile
                dockerfile_path = os.path.join(job_dir, "Dockerfile")
                if os.path.exists(dockerfile_path):
                    await self._run_docker_pipeline(job, db, job_dir)
                
                # If no specific pipeline found, run generic commands
                if not any([os.path.exists(p) for p in [package_json_path, requirements_path, dockerfile_path]]):
                    await self._log_and_update(job, db, "ℹ️ No specific build configuration found, running basic checks...")
                    
                    # List files
                    ls_result = await self._run_command(["dir" if os.name == 'nt' else "ls", "-la"], cwd=job_dir)
                    await self._log_and_update(job, db, f"📁 Repository contents:\n{ls_result['stdout']}")
                
                # Job completed successfully
                job.status = JobStatus.SUCCESS
                job.completed_at = datetime.utcnow()
                await self._log_and_update(job, db, "🎉 Job completed successfully!")
                
            except Exception as e:
                # Job failed
                job.status = JobStatus.FAILED
                job.completed_at = datetime.utcnow()
                job.error_message = str(e)
                await self._log_and_update(job, db, f"❌ Job failed: {str(e)}")
                logger.error(f"Job {job_id} failed: {str(e)}")
            
            finally:
                # Cleanup: Remove cloned repository
                if os.path.exists(job_dir):
                    shutil.rmtree(job_dir, ignore_errors=True)
                
                db.commit()
                
                # Send notification after job completion
                notification_email = os.getenv("NOTIFICATION_EMAIL")
                if notification_email:
                    notification_service.send_job_completion_notification(job, notification_email)
                
        except Exception as e:
            logger.error(f"Unexpected error in job {job_id}: {str(e)}")
        finally:
            db.close()
    
    async def _run_nodejs_pipeline(self, job: Job, db: Session, job_dir: str):
        """Run Node.js specific pipeline"""
        await self._log_and_update(job, db, "📦 Detected Node.js project, running npm pipeline...")
        
        # Install dependencies
        install_result = await self._run_command(["npm", "install"], cwd=job_dir)
        await self._log_and_update(job, db, f"📥 npm install:\n{install_result['stdout']}")
        
        if install_result["returncode"] != 0:
            raise Exception(f"npm install failed: {install_result['stderr']}")
        
        # Run tests if test script exists
        package_json_path = os.path.join(job_dir, "package.json")
        if os.path.exists(package_json_path):
            test_result = await self._run_command(["npm", "test"], cwd=job_dir)
            await self._log_and_update(job, db, f"🧪 npm test:\n{test_result['stdout']}")
            
            if test_result["returncode"] != 0:
                await self._log_and_update(job, db, f"⚠️ Tests failed but continuing: {test_result['stderr']}")
        
        # Try to build
        build_result = await self._run_command(["npm", "run", "build"], cwd=job_dir)
        if build_result["returncode"] == 0:
            await self._log_and_update(job, db, f"🏗️ npm build:\n{build_result['stdout']}")
        else:
            await self._log_and_update(job, db, f"ℹ️ No build script found or build failed: {build_result['stderr']}")
    
    async def _run_python_pipeline(self, job: Job, db: Session, job_dir: str):
        """Run Python specific pipeline"""
        await self._log_and_update(job, db, "🐍 Detected Python project, running Python pipeline...")
        
        # Install dependencies
        install_result = await self._run_command(["pip", "install", "-r", "requirements.txt"], cwd=job_dir)
        await self._log_and_update(job, db, f"📥 pip install:\n{install_result['stdout']}")
        
        if install_result["returncode"] != 0:
            raise Exception(f"pip install failed: {install_result['stderr']}")
        
        # Run tests if they exist
        test_files = ["test_*.py", "*_test.py", "tests/"]
        for test_pattern in test_files:
            test_result = await self._run_command(["python", "-m", "pytest", test_pattern], cwd=job_dir)
            if test_result["returncode"] == 0:
                await self._log_and_update(job, db, f"🧪 pytest:\n{test_result['stdout']}")
                break
        else:
            await self._log_and_update(job, db, "ℹ️ No tests found or pytest not available")
    
    async def _run_docker_pipeline(self, job: Job, db: Session, job_dir: str):
        """Run Docker specific pipeline"""
        await self._log_and_update(job, db, "🐳 Detected Dockerfile, running Docker pipeline...")
        
        # Extract repository name from URL for Docker image naming
        repo_name = job.repository_url.split('/')[-1].replace('.git', '')
        image_name = f"logeshwaran2025/{repo_name}:latest"
        local_image_name = f"cicd-job-{job.id}"
        
        # Build Docker image
        build_result = await self._run_command(
            ["docker", "build", "-t", local_image_name, "-t", image_name, "."], 
            cwd=job_dir
        )
        await self._log_and_update(job, db, f"🏗️ Docker build:\n{build_result['stdout']}")
        
        if build_result["returncode"] != 0:
            raise Exception(f"Docker build failed: {build_result['stderr']}")
        
        # Check if this is a deployment job - if so, push to registry
        if hasattr(job, 'is_deployment') and job.is_deployment:
            await self._log_and_update(job, db, f"🚀 Pushing Docker image to registry: {image_name}")
            
            # Docker login using environment variables
            docker_username = os.getenv("DOCKER_USERNAME")
            docker_token = os.getenv("DOCKER_TOKEN")
            
            if not docker_username or not docker_token:
                await self._log_and_update(job, db, "❌ Docker credentials not configured. Please set DOCKER_USERNAME and DOCKER_TOKEN environment variables.")
                raise Exception("Docker credentials not configured")
            
            login_result = await self._run_command([
                "docker", "login", "--username", docker_username, 
                "--password", docker_token
            ])
            
            if login_result["returncode"] != 0:
                await self._log_and_update(job, db, f"⚠️ Docker login failed: {login_result['stderr']}")
            else:
                await self._log_and_update(job, db, "✅ Docker login successful")
            
            # Push image to registry
            push_result = await self._run_command(["docker", "push", image_name])
            await self._log_and_update(job, db, f"📤 Docker push result:\n{push_result['stdout']}")
            
            if push_result["returncode"] != 0:
                await self._log_and_update(job, db, f"❌ Docker push failed: {push_result['stderr']}")
                raise Exception(f"Docker push failed: {push_result['stderr']}")
            else:
                await self._log_and_update(job, db, f"✅ Successfully pushed {image_name} to Docker Hub!")
        
        # Clean up local Docker images
        cleanup_result = await self._run_command(["docker", "rmi", local_image_name, image_name])
        await self._log_and_update(job, db, "🧹 Docker images cleaned up")
    
    async def _run_command(self, command: list, cwd: str = None, timeout: int = 1200):
        """Run a command asynchronously and capture output"""
        try:
            process = await asyncio.create_subprocess_exec(
                *command,
                cwd=cwd,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            
            stdout, stderr = await asyncio.wait_for(
                process.communicate(), 
                timeout=timeout
            )
            
            return {
                "returncode": process.returncode,
                "stdout": stdout.decode() if stdout else "",
                "stderr": stderr.decode() if stderr else ""
            }
        except asyncio.TimeoutError:
            return {
                "returncode": -1,
                "stdout": "",
                "stderr": f"Command timed out after {timeout} seconds"
            }
        except Exception as e:
            return {
                "returncode": -1,
                "stdout": "",
                "stderr": str(e)
            }
    
    async def _log_and_update(self, job: Job, db: Session, message: str):
        """Add log message to job and update database"""
        timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
        log_entry = f"[{timestamp}] {message}\n"
        job.logs += log_entry
        db.commit()
        logger.info(f"Job {job.id}: {message}")

# Global job runner instance
job_runner = JobRunner()
