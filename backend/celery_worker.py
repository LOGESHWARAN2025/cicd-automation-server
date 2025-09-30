"""
Enhanced Celery Worker for CI/CD Job Processing
Handles distributed job execution with Redis as broker
"""

import os
import subprocess
import tempfile
import shutil
import logging
from datetime import datetime
from celery import Celery
from sqlalchemy.orm import sessionmaker
from database import engine, Job, JobStatus

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Create Celery app
celery_app = Celery(
    'cicd_worker',
    broker=os.getenv('REDIS_URL', 'redis://localhost:6379/0'),
    backend=os.getenv('REDIS_URL', 'redis://localhost:6379/0'),
    include=['celery_worker']
)

# Celery configuration
celery_app.conf.update(
    task_serializer='json',
    accept_content=['json'],
    result_serializer='json',
    timezone='UTC',
    enable_utc=True,
    task_track_started=True,
    task_time_limit=30 * 60,  # 30 minutes max per job
    task_soft_time_limit=25 * 60,  # 25 minutes soft limit
    worker_prefetch_multiplier=1,
    worker_max_tasks_per_child=1000,
)

# Database session
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

@celery_app.task(bind=True)
def execute_ci_job(self, job_id: str):
    """
    Execute a CI/CD job in the background
    
    Args:
        job_id: The ID of the job to execute
        
    Returns:
        dict: Job execution result
    """
    db = SessionLocal()
    job = None
    
    try:
        # Get job from database
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            logger.error(f"Job {job_id} not found")
            return {"status": "failed", "error": "Job not found"}
        
        # Update job status to running
        job.status = JobStatus.RUNNING
        job.started_at = datetime.utcnow()
        db.commit()
        
        logger.info(f"Starting job {job_id}: {job.repository_url}")
        
        # Create temporary directory for cloning
        temp_dir = tempfile.mkdtemp(prefix=f"cicd_job_{job_id}_")
        logs = []
        
        try:
            # Clone repository
            logs.append(f"🔄 Cloning repository: {job.repository_url}")
            clone_cmd = ["git", "clone", "--depth", "1"]
            
            if job.branch and job.branch != "main":
                clone_cmd.extend(["-b", job.branch])
            
            clone_cmd.extend([job.repository_url, temp_dir])
            
            result = subprocess.run(
                clone_cmd,
                capture_output=True,
                text=True,
                timeout=1200  # 20 minutes timeout for clone
            )
            
            if result.returncode != 0:
                raise Exception(f"Git clone failed: {result.stderr}")
            
            logs.append("✅ Repository cloned successfully")
            
            # Detect project type and run appropriate commands
            project_commands = detect_project_type(temp_dir)
            logs.append(f"🔍 Detected project type: {project_commands['type']}")
            
            # Execute build commands
            for i, cmd in enumerate(project_commands['commands']):
                logs.append(f"🔨 Step {i+1}: {' '.join(cmd)}")
                
                result = subprocess.run(
                    cmd,
                    cwd=temp_dir,
                    capture_output=True,
                    text=True,
                    timeout=600  # 10 minutes per command
                )
                
                # Add command output to logs
                if result.stdout:
                    logs.extend(result.stdout.split('\n'))
                if result.stderr:
                    logs.extend(result.stderr.split('\n'))
                
                if result.returncode != 0:
                    raise Exception(f"Command failed with exit code {result.returncode}")
                
                logs.append(f"✅ Step {i+1} completed successfully")
            
            # Job completed successfully
            job.status = JobStatus.SUCCESS
            job.completed_at = datetime.utcnow()
            job.logs = '\n'.join(logs)
            db.commit()
            
            logger.info(f"Job {job_id} completed successfully")
            return {
                "status": "success",
                "logs": '\n'.join(logs),
                "duration": str(job.completed_at - job.started_at)
            }
            
        except subprocess.TimeoutExpired:
            raise Exception("Job timed out")
        except Exception as e:
            raise e
        finally:
            # Clean up temporary directory
            if os.path.exists(temp_dir):
                shutil.rmtree(temp_dir, ignore_errors=True)
    
    except Exception as e:
        error_msg = str(e)
        logger.error(f"Job {job_id} failed: {error_msg}")
        
        if job:
            job.status = JobStatus.FAILED
            job.completed_at = datetime.utcnow()
            job.error_message = error_msg
            job.logs = '\n'.join(logs) if 'logs' in locals() else f"Job failed: {error_msg}"
            db.commit()
        
        return {
            "status": "failed",
            "error": error_msg,
            "logs": '\n'.join(logs) if 'logs' in locals() else ""
        }
    
    finally:
        db.close()

def detect_project_type(project_dir):
    """
    Detect project type and return appropriate build commands
    
    Args:
        project_dir: Path to the project directory
        
    Returns:
        dict: Project type and build commands
    """
    # Check for different project types
    if os.path.exists(os.path.join(project_dir, "package.json")):
        return {
            "type": "Node.js",
            "commands": [
                ["npm", "install"],
                ["npm", "test"],
                ["npm", "run", "build"]
            ]
        }
    elif os.path.exists(os.path.join(project_dir, "requirements.txt")):
        return {
            "type": "Python",
            "commands": [
                ["pip", "install", "-r", "requirements.txt"],
                ["python", "-m", "pytest", "--tb=short"],
                ["python", "setup.py", "build"]
            ]
        }
    elif os.path.exists(os.path.join(project_dir, "Dockerfile")):
        return {
            "type": "Docker",
            "commands": [
                ["docker", "build", "-t", "cicd-test", "."],
                ["docker", "run", "--rm", "cicd-test", "test"]
            ]
        }
    elif os.path.exists(os.path.join(project_dir, "pom.xml")):
        return {
            "type": "Maven (Java)",
            "commands": [
                ["mvn", "clean", "compile"],
                ["mvn", "test"],
                ["mvn", "package"]
            ]
        }
    elif os.path.exists(os.path.join(project_dir, "go.mod")):
        return {
            "type": "Go",
            "commands": [
                ["go", "mod", "download"],
                ["go", "test", "./..."],
                ["go", "build", "./..."]
            ]
        }
    else:
        return {
            "type": "Generic",
            "commands": [
                ["echo", "No specific build system detected"],
                ["ls", "-la"],
                ["echo", "Build completed"]
            ]
        }

# Periodic cleanup task
@celery_app.task
def cleanup_old_jobs():
    """Clean up old completed jobs (older than 7 days)"""
    from datetime import timedelta
    
    db = SessionLocal()
    try:
        cutoff_date = datetime.utcnow() - timedelta(days=7)
        old_jobs = db.query(Job).filter(
            Job.completed_at < cutoff_date,
            Job.status.in_([JobStatus.SUCCESS, JobStatus.FAILED, JobStatus.CANCELLED])
        ).all()
        
        for job in old_jobs:
            db.delete(job)
        
        db.commit()
        logger.info(f"Cleaned up {len(old_jobs)} old jobs")
        return f"Cleaned up {len(old_jobs)} jobs"
    
    finally:
        db.close()

# Celery beat schedule for periodic tasks
celery_app.conf.beat_schedule = {
    'cleanup-old-jobs': {
        'task': 'celery_worker.cleanup_old_jobs',
        'schedule': 24 * 60 * 60,  # Run daily
    },
}

if __name__ == '__main__':
    celery_app.start()
