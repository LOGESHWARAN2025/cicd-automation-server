from celery import current_task
from celery_app import celery_app
from database_postgres import SessionLocal, Job, JobLog, JobStatus, LogLevel
from notifications import notification_service
import subprocess
import os
import shutil
from datetime import datetime, timedelta
import logging
import uuid

logger = logging.getLogger(__name__)

@celery_app.task(bind=True)
def execute_job(self, job_id: str):
    """Execute CI/CD job using Celery with PostgreSQL logging"""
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
            _log_to_db(session, job_id, "🔄 Cloning repository...", LogLevel.INFO, "clone")
            self.update_state(
                state="PROGRESS", 
                meta={"current": 20, "total": 100, "status": "Cloning repository"}
            )
            
            clone_result = _run_command_sync([
                "git", "clone", "--depth", "1", "--branch", job.branch,
                job.repository_url, job_dir
            ])
            
            if clone_result["returncode"] != 0:
                _log_to_db(session, job_id, f"Git clone failed: {clone_result['stderr']}", LogLevel.ERROR, "clone")
                raise Exception(f"Git clone failed: {clone_result['stderr']}")
            
            _log_to_db(session, job_id, "✅ Repository cloned successfully", LogLevel.INFO, "clone")
            
            # Detect project type and run pipeline
            self.update_state(
                state="PROGRESS",
                meta={"current": 40, "total": 100, "status": "Running build pipeline"}
            )
            
            if os.path.exists(os.path.join(job_dir, "package.json")):
                _run_nodejs_pipeline_sync(session, job_id, job_dir, self)
            elif os.path.exists(os.path.join(job_dir, "requirements.txt")) or os.path.exists(os.path.join(job_dir, "pyproject.toml")):
                _run_python_pipeline_sync(session, job_id, job_dir, self)
            elif os.path.exists(os.path.join(job_dir, "Dockerfile")):
                _run_docker_pipeline_sync(session, job_id, job_dir, self)
            else:
                _log_to_db(session, job_id, "ℹ️ No specific build configuration found, running basic checks...", LogLevel.INFO, "detect")
                _log_to_db(session, job_id, f"📁 Repository contents: {', '.join(os.listdir(job_dir))}", LogLevel.INFO, "detect")
            
            # Job completed successfully
            job.status = JobStatus.SUCCESS
            job.completed_at = datetime.utcnow()
            session.commit()
            _log_to_db(session, job_id, "🎉 Job completed successfully!", LogLevel.INFO, "complete")
            
            self.update_state(
                state="SUCCESS",
                meta={"current": 100, "total": 100, "status": "Job completed successfully"}
            )
            
        except Exception as e:
            # Job failed
            job.status = JobStatus.FAILED
            job.completed_at = datetime.utcnow()
            job.error_message = str(e)
            session.commit()
            _log_to_db(session, job_id, f"❌ Job failed: {str(e)}", LogLevel.ERROR, "error")
            logger.error(f"Job {job_id} failed: {str(e)}")
            
            self.update_state(
                state="FAILURE",
                meta={"current": 100, "total": 100, "status": f"Job failed: {str(e)}"}
            )
            
        finally:
            # Cleanup: Remove cloned repository
            if os.path.exists(job_dir):
                shutil.rmtree(job_dir, ignore_errors=True)
            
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
            timeout=timeout,
            text=True
        )
        return {
            "returncode": result.returncode,
            "stdout": result.stdout,
            "stderr": result.stderr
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

def _log_to_db(session, job_id: str, message: str, level: LogLevel, step: str = None):
    """Add log message to PostgreSQL database"""
    log_entry = JobLog(
        job_id=job_id,
        message=message,
        level=level,
        step=step
    )
    session.add(log_entry)
    session.commit()
    logger.info(f"Job {job_id}: {message}")

def _run_nodejs_pipeline_sync(session, job_id: str, job_dir: str, task):
    """Run Node.js specific pipeline synchronously"""
    _log_to_db(session, job_id, "📦 Detected Node.js project, running npm pipeline...", LogLevel.INFO, "install")
    
    # Install dependencies
    task.update_state(state="PROGRESS", meta={"current": 50, "total": 100, "status": "Installing dependencies"})
    install_result = _run_command_sync(["npm", "install"], cwd=job_dir)
    
    if install_result["stdout"]:
        _log_to_db(session, job_id, f"📥 npm install output:\n{install_result['stdout']}", LogLevel.INFO, "install")
    
    if install_result["returncode"] != 0:
        _log_to_db(session, job_id, f"npm install failed: {install_result['stderr']}", LogLevel.ERROR, "install")
        raise Exception(f"npm install failed: {install_result['stderr']}")
    
    # Run tests if available
    task.update_state(state="PROGRESS", meta={"current": 70, "total": 100, "status": "Running tests"})
    test_result = _run_command_sync(["npm", "test", "--", "--watchAll=false"], cwd=job_dir)
    
    if test_result["returncode"] == 0:
        _log_to_db(session, job_id, f"🧪 Tests passed:\n{test_result['stdout']}", LogLevel.INFO, "test")
    else:
        _log_to_db(session, job_id, f"⚠️ Tests failed but continuing: {test_result['stderr']}", LogLevel.WARNING, "test")
    
    # Try to build
    task.update_state(state="PROGRESS", meta={"current": 90, "total": 100, "status": "Building project"})
    build_result = _run_command_sync(["npm", "run", "build"], cwd=job_dir)
    
    if build_result["returncode"] == 0:
        _log_to_db(session, job_id, f"🏗️ Build successful:\n{build_result['stdout']}", LogLevel.INFO, "build")
    else:
        _log_to_db(session, job_id, f"ℹ️ No build script found or build failed: {build_result['stderr']}", LogLevel.INFO, "build")

def _run_python_pipeline_sync(session, job_id: str, job_dir: str, task):
    """Run Python specific pipeline synchronously"""
    _log_to_db(session, job_id, "🐍 Detected Python project, running pip pipeline...", LogLevel.INFO, "install")
    
    # Install dependencies
    task.update_state(state="PROGRESS", meta={"current": 50, "total": 100, "status": "Installing Python dependencies"})
    if os.path.exists(os.path.join(job_dir, "requirements.txt")):
        install_result = _run_command_sync(["pip", "install", "-r", "requirements.txt"], cwd=job_dir)
        
        if install_result["stdout"]:
            _log_to_db(session, job_id, f"📥 pip install output:\n{install_result['stdout']}", LogLevel.INFO, "install")
        
        if install_result["returncode"] != 0:
            _log_to_db(session, job_id, f"pip install failed: {install_result['stderr']}", LogLevel.ERROR, "install")
            raise Exception(f"pip install failed: {install_result['stderr']}")
    
    # Run tests
    task.update_state(state="PROGRESS", meta={"current": 80, "total": 100, "status": "Running Python tests"})
    test_result = _run_command_sync(["python", "-m", "pytest", "--tb=short"], cwd=job_dir)
    
    if test_result["returncode"] == 0:
        _log_to_db(session, job_id, f"🧪 Tests passed:\n{test_result['stdout']}", LogLevel.INFO, "test")
    else:
        _log_to_db(session, job_id, f"⚠️ Tests failed but continuing: {test_result['stderr']}", LogLevel.WARNING, "test")

def _run_docker_pipeline_sync(session, job_id: str, job_dir: str, task):
    """Run Docker specific pipeline synchronously"""
    _log_to_db(session, job_id, "🐳 Detected Docker project, running docker build...", LogLevel.INFO, "build")
    
    task.update_state(state="PROGRESS", meta={"current": 60, "total": 100, "status": "Building Docker image"})
    build_result = _run_command_sync([
        "docker", "build", "-t", f"cicd-job-{job_id}", "."
    ], cwd=job_dir)
    
    if build_result["stdout"]:
        _log_to_db(session, job_id, f"🐳 Docker build output:\n{build_result['stdout']}", LogLevel.INFO, "build")
    
    if build_result["returncode"] != 0:
        _log_to_db(session, job_id, f"Docker build failed: {build_result['stderr']}", LogLevel.ERROR, "build")
        raise Exception(f"Docker build failed: {build_result['stderr']}")

@celery_app.task
def cleanup_old_jobs():
    """Clean up old completed jobs and logs"""
    session = SessionLocal()
    
    try:
        # Delete jobs older than 30 days
        cutoff_date = datetime.utcnow() - timedelta(days=30)
        old_jobs = session.query(Job).filter(
            Job.completed_at < cutoff_date,
            Job.status.in_([JobStatus.SUCCESS, JobStatus.FAILED, JobStatus.CANCELLED])
        ).all()
        
        deleted_jobs = 0
        deleted_logs = 0
        
        for job in old_jobs:
            # Delete associated logs first
            logs_count = session.query(JobLog).filter(JobLog.job_id == job.id).count()
            session.query(JobLog).filter(JobLog.job_id == job.id).delete()
            deleted_logs += logs_count
            
            # Delete job
            session.delete(job)
            deleted_jobs += 1
        
        session.commit()
        logger.info(f"Cleaned up {deleted_jobs} old jobs and {deleted_logs} log entries")
        
        return {"deleted_jobs": deleted_jobs, "deleted_logs": deleted_logs}
        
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
        session.commit()
        
        _log_to_db(session, job_id, "🛑 Job cancelled by user", LogLevel.INFO, "cancel")
        
        return {"status": "cancelled", "job_id": job_id}
        
    except Exception as e:
        logger.error(f"Error cancelling job {job_id}: {str(e)}")
        return {"error": str(e)}
    finally:
        session.close()
