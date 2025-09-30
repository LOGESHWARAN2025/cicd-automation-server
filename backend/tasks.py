from celery import current_task
from celery_app import celery_app
from database import SessionLocal, Job, JobStatus
from notifications import notification_service
import asyncio
import subprocess
import os
import shutil
import tempfile
from datetime import datetime, timedelta
import logging
import uuid

logger = logging.getLogger(__name__)

@celery_app.task(bind=True)
def execute_job(self, job_id: str):
    """Execute CI/CD job using Celery"""
    session = SessionLocal()
    
    try:
        # Get job from database
        job = session.query(Job).filter(Job.id == job_id).first()
        if not job:
            logger.error(f"Job {job_id} not found")
            return {"status": "error", "message": "Job not found"}
        
        # Update job status to running
        job.status = JobStatus.RUNNING
        job.started_at = datetime.utcnow()
        job.celery_task_id = self.request.id
        session.commit()
        
        # Update task state
        self.update_state(
            state="PROGRESS",
            meta={"current": 0, "total": 100, "status": "Starting job execution"}
        )
        
        # Create temporary directory for repository
        repos_dir = "repos"
        os.makedirs(repos_dir, exist_ok=True)
        job_dir = os.path.join(repos_dir, f"job_{job_id}")
        
        try:
            # Clone repository
            _log_and_update_sync(job, session, "🔄 Cloning repository...")
            self.update_state(
                state="PROGRESS", 
                meta={"current": 20, "total": 100, "status": "Cloning repository"}
            )
            
            clone_result = _run_command_sync([
                "git", "clone", "--depth", "1", "--branch", job.branch,
                job.repository_url, job_dir
            ])
            
            if clone_result["returncode"] != 0:
                raise Exception(f"Git clone failed: {clone_result['stderr']}")
            
            _log_and_update_sync(job, session, "✅ Repository cloned successfully")
            
            # Detect project type and run pipeline
            self.update_state(
                state="PROGRESS",
                meta={"current": 40, "total": 100, "status": "Running build pipeline"}
            )
            
            if os.path.exists(os.path.join(job_dir, "package.json")):
                _run_nodejs_pipeline_sync(job, session, job_dir, self)
            elif os.path.exists(os.path.join(job_dir, "requirements.txt")) or os.path.exists(os.path.join(job_dir, "pyproject.toml")):
                _run_python_pipeline_sync(job, session, job_dir, self)
            elif os.path.exists(os.path.join(job_dir, "Dockerfile")):
                _run_docker_pipeline_sync(job, session, job_dir, self)
            else:
                _log_and_update_sync(job, session, "ℹ️ No specific build configuration found, running basic checks...")
                _log_and_update_sync(job, session, f"📁 Repository contents:\n{os.listdir(job_dir)}")
            
            # Job completed successfully
            job.status = JobStatus.SUCCESS
            job.completed_at = datetime.utcnow()
            _log_and_update_sync(job, session, "🎉 Job completed successfully!")
            
            self.update_state(
                state="SUCCESS",
                meta={"current": 100, "total": 100, "status": "Job completed successfully"}
            )
            
        except Exception as e:
            # Job failed
            job.status = JobStatus.FAILED
            job.completed_at = datetime.utcnow()
            job.error_message = str(e)
            _log_and_update_sync(job, session, f"❌ Job failed: {str(e)}")
            logger.error(f"Job {job_id} failed: {str(e)}")
            
            self.update_state(
                state="FAILURE",
                meta={"current": 100, "total": 100, "status": f"Job failed: {str(e)}"}
            )
            
        finally:
            # Cleanup: Remove cloned repository
            if os.path.exists(job_dir):
                shutil.rmtree(job_dir, ignore_errors=True)
            
            session.commit()
            
            # Send notification
            notification_email = os.getenv("NOTIFICATION_EMAIL")
            if notification_email:
                notification_service.send_job_completion_notification(job, notification_email)
        
        return {
            "status": job.status.value,
            "job_id": job_id,
            "completed_at": job.completed_at.isoformat() if job.completed_at else None
        }
        
    except Exception as e:
        logger.error(f"Unexpected error in job {job_id}: {str(e)}")
        return {"status": "error", "message": str(e)}
    finally:
        session.close()

def _run_command_sync(cmd, cwd=None, timeout=1200):
    """Run command synchronously"""
    try:
        result = subprocess.run(
            cmd,
            cwd=cwd,
            capture_output=True,
            timeout=timeout
        )
        return {
            "returncode": result.returncode,
            "stdout": result.stdout.decode('utf-8', errors='ignore'),
            "stderr": result.stderr.decode('utf-8', errors='ignore')
        }
    except subprocess.TimeoutExpired:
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

def _log_and_update_sync(job: Job, session, message: str):
    """Add log message to job and update database synchronously"""
    timestamp = datetime.utcnow().strftime("%Y-%m-%d %H:%M:%S")
    log_entry = f"[{timestamp}] {message}\n"
    job.logs += log_entry
    session.commit()
    logger.info(f"Job {job.id}: {message}")

def _run_nodejs_pipeline_sync(job: Job, session, job_dir: str, task):
    """Run Node.js specific pipeline synchronously"""
    _log_and_update_sync(job, session, "📦 Detected Node.js project, running npm pipeline...")
    
    # Install dependencies
    task.update_state(state="PROGRESS", meta={"current": 50, "total": 100, "status": "Installing dependencies"})
    install_result = _run_command_sync(["npm", "install"], cwd=job_dir)
    _log_and_update_sync(job, session, f"📥 npm install:\n{install_result['stdout']}")
    
    if install_result["returncode"] != 0:
        raise Exception(f"npm install failed: {install_result['stderr']}")
    
    # Run tests if available
    task.update_state(state="PROGRESS", meta={"current": 70, "total": 100, "status": "Running tests"})
    test_result = _run_command_sync(["npm", "test", "--", "--watchAll=false"], cwd=job_dir)
    if test_result["returncode"] == 0:
        _log_and_update_sync(job, session, f"🧪 npm test:\n{test_result['stdout']}")
    else:
        _log_and_update_sync(job, session, f"⚠️ Tests failed but continuing: {test_result['stderr']}")
    
    # Try to build
    task.update_state(state="PROGRESS", meta={"current": 90, "total": 100, "status": "Building project"})
    build_result = _run_command_sync(["npm", "run", "build"], cwd=job_dir)
    if build_result["returncode"] == 0:
        _log_and_update_sync(job, session, f"🏗️ npm build:\n{build_result['stdout']}")
    else:
        _log_and_update_sync(job, session, f"ℹ️ No build script found or build failed: {build_result['stderr']}")

def _run_python_pipeline_sync(job: Job, session, job_dir: str, task):
    """Run Python specific pipeline synchronously"""
    _log_and_update_sync(job, session, "🐍 Detected Python project, running pip pipeline...")
    
    # Install dependencies
    task.update_state(state="PROGRESS", meta={"current": 50, "total": 100, "status": "Installing Python dependencies"})
    if os.path.exists(os.path.join(job_dir, "requirements.txt")):
        install_result = _run_command_sync(["pip", "install", "-r", "requirements.txt"], cwd=job_dir)
        _log_and_update_sync(job, session, f"📥 pip install:\n{install_result['stdout']}")
        
        if install_result["returncode"] != 0:
            raise Exception(f"pip install failed: {install_result['stderr']}")
    
    # Run tests
    task.update_state(state="PROGRESS", meta={"current": 80, "total": 100, "status": "Running Python tests"})
    test_result = _run_command_sync(["python", "-m", "pytest", "--tb=short"], cwd=job_dir)
    if test_result["returncode"] == 0:
        _log_and_update_sync(job, session, f"🧪 pytest:\n{test_result['stdout']}")
    else:
        _log_and_update_sync(job, session, f"⚠️ Tests failed but continuing: {test_result['stderr']}")

def _run_docker_pipeline_sync(job: Job, session, job_dir: str, task):
    """Run Docker specific pipeline synchronously"""
    _log_and_update_sync(job, session, "🐳 Detected Docker project, running docker build...")
    
    task.update_state(state="PROGRESS", meta={"current": 60, "total": 100, "status": "Building Docker image"})
    build_result = _run_command_sync([
        "docker", "build", "-t", f"cicd-job-{job.id}", "."
    ], cwd=job_dir)
    
    _log_and_update_sync(job, session, f"🐳 docker build:\n{build_result['stdout']}")
    
    if build_result["returncode"] != 0:
        raise Exception(f"Docker build failed: {build_result['stderr']}")

@celery_app.task
def cleanup_old_jobs():
    """Clean up old completed jobs"""
    session = SessionLocal()
    
    try:
        # Delete jobs older than 30 days
        cutoff_date = datetime.utcnow() - timedelta(days=30)
        old_jobs = session.query(Job).filter(
            Job.completed_at < cutoff_date,
            Job.status.in_([JobStatus.SUCCESS, JobStatus.FAILED, JobStatus.CANCELLED])
        ).all()
        
        deleted_count = 0
        for job in old_jobs:
            session.delete(job)
            deleted_count += 1
        
        session.commit()
        logger.info(f"Cleaned up {deleted_count} old jobs")
        
        return {"deleted_jobs": deleted_count}
        
    except Exception as e:
        logger.error(f"Error during cleanup: {str(e)}")
        return {"error": str(e)}
    finally:
        session.close()

@celery_app.task
def cancel_job(job_id: str):
    """Cancel a running job"""
    session = SessionLocal()
    
    try:
        job = session.query(Job).filter(Job.id == job_id).first()
        if not job:
            return {"error": "Job not found"}
        
        if job.status not in [JobStatus.QUEUED, JobStatus.RUNNING]:
            return {"error": "Job cannot be cancelled"}
        
        # Revoke Celery task if it exists
        if job.celery_task_id:
            celery_app.control.revoke(job.celery_task_id, terminate=True)
        
        # Update job status
        job.status = JobStatus.CANCELLED
        job.completed_at = datetime.utcnow()
        _log_and_update_sync(job, session, "🛑 Job cancelled by user")
        
        return {"status": "cancelled", "job_id": job_id}
        
    except Exception as e:
        logger.error(f"Error cancelling job {job_id}: {str(e)}")
        return {"error": str(e)}
    finally:
        session.close()
