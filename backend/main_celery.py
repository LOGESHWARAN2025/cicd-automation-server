"""
Enhanced CI/CD Server with Celery Integration
Scalable job processing with Redis + Celery
"""

import os
import uuid
from datetime import datetime
from fastapi import FastAPI, HTTPException, Depends, Request
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from sqlalchemy import desc
from typing import List, Optional
from pydantic import BaseModel

# Import existing components
from database import get_db, Job, JobStatus
from models import JobCreate, JobResponse, WebhookPayload, JobStats
from webhook_security import webhook_security, rate_limiter

# Import Celery worker
from celery_worker import celery_app, execute_ci_job

# Authentication models
class UserLogin(BaseModel):
    username: str
    password: str

class UserCreate(BaseModel):
    username: str
    email: str
    password: str

class UserResponse(BaseModel):
    username: str
    email: str
    is_admin: bool = False

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"

# Global user storage (in-memory for demo)
registered_users = {
    "admin": {"password": "admin123", "email": "admin@cicd.local", "is_admin": True},
    "user": {"password": "user123", "email": "user@cicd.local", "is_admin": False}
}

app = FastAPI(
    title="CI/CD Automation Server (Celery Enhanced)",
    description="Scalable CI/CD automation server with Redis + Celery job queues",
    version="2.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000", "http://localhost:3001", "http://127.0.0.1:3001", "http://localhost:3002", "http://127.0.0.1:3002"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/")
async def root():
    return {
        "message": "CI/CD Automation Server (Celery Enhanced) is running",
        "version": "2.0.0",
        "features": ["Redis Job Queue", "Celery Workers", "Scalable Processing"]
    }

# Authentication endpoints (same as before)
@app.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin):
    """Login endpoint with dynamic user storage"""
    if user_credentials.username not in registered_users:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    user = registered_users[user_credentials.username]
    if user["password"] != user_credentials.password:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    token = f"simple_token_{user_credentials.username}_{datetime.now().timestamp()}"
    return Token(access_token=token, token_type="bearer")

@app.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    """Registration endpoint that stores new users"""
    if user_data.username in registered_users:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    registered_users[user_data.username] = {
        "password": user_data.password,
        "email": user_data.email,
        "is_admin": False
    }
    
    return UserResponse(
        username=user_data.username,
        email=user_data.email,
        is_admin=False
    )

@app.get("/auth/me", response_model=UserResponse)
async def get_current_user(request: Request):
    """Get current user info"""
    auth_header = request.headers.get("Authorization", "")
    
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    
    try:
        token_parts = token.split("_")
        if len(token_parts) >= 3 and token_parts[0] == "simple" and token_parts[1] == "token":
            username = token_parts[2]
            
            if username in registered_users:
                user_data = registered_users[username]
                return UserResponse(
                    username=username,
                    email=user_data["email"],
                    is_admin=user_data["is_admin"]
                )
        
        raise HTTPException(status_code=401, detail="Invalid token")
    except Exception:
        raise HTTPException(status_code=401, detail="Invalid token")

@app.get("/auth/api-keys")
async def get_api_keys():
    """Get user API keys - demo"""
    return []

@app.post("/auth/api-keys")
async def create_api_key():
    """Create API key - demo"""
    return {
        "id": "demo-key-id",
        "name": "Demo Key",
        "key": "demo_api_key_12345",
        "created_at": "2024-01-01T00:00:00Z"
    }

# Enhanced webhook endpoint with Celery
@app.post("/webhook")
async def webhook_handler(
    request: Request,
    db: Session = Depends(get_db)
):
    """Handle Git webhook events with Celery job processing"""
    try:
        # Rate limiting check
        client_ip = request.client.host
        if not rate_limiter.is_allowed(client_ip):
            raise HTTPException(
                status_code=429, 
                detail="Rate limit exceeded. Too many webhook requests."
            )
        
        # Validate webhook security
        payload = await webhook_security.validate_webhook(request)
        
        # Extract repository information
        repository = payload.get("repository", {})
        ref = payload.get("ref", "")
        head_commit = payload.get("head_commit", {})
        pusher = payload.get("pusher", {})
        
        # Parse branch from ref
        branch = ref.split("/")[-1] if ref else "main"
        
        # Extract repository URL
        repo_url = repository.get("clone_url") or repository.get("git_url", "")
        if not repo_url:
            raise HTTPException(status_code=400, detail="Repository URL not found in payload")
        
        # Create new job in database
        job_id = str(uuid.uuid4())
        job = Job(
            id=job_id,
            repository_url=repo_url,
            branch=branch,
            commit_hash=head_commit.get("id", ""),
            commit_message=head_commit.get("message", ""),
            author=pusher.get("name", "") or head_commit.get("author", {}).get("name", ""),
            status=JobStatus.QUEUED,
            created_at=datetime.utcnow()
        )
        
        db.add(job)
        db.commit()
        
        # Queue job for execution with Celery
        task = execute_ci_job.delay(job_id)
        
        return {
            "message": "Webhook received and job queued successfully",
            "job_id": job_id,
            "task_id": task.id,
            "status": "queued",
            "repository": repo_url,
            "branch": branch,
            "processing": "celery_worker"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Webhook processing failed: {str(e)}")

# Enhanced job creation with Celery
@app.post("/jobs", response_model=JobResponse)
async def create_job(
    job_data: JobCreate,
    db: Session = Depends(get_db)
):
    """Create a new CI/CD job and queue it for processing"""
    job_id = str(uuid.uuid4())
    
    job = Job(
        id=job_id,
        repository_url=job_data.repository_url,
        branch=job_data.branch or "main",
        commit_hash="",
        commit_message=f"Manual job creation: {job_data.repository_url}",
        author="Manual",
        status=JobStatus.QUEUED,
        created_at=datetime.utcnow()
    )
    
    db.add(job)
    db.commit()
    
    # Queue job for execution with Celery
    task = execute_ci_job.delay(job_id)
    
    # Return job with task information
    job_response = JobResponse.from_orm(job)
    job_response.task_id = task.id
    
    return job_response

# Job status endpoint with Celery task info
@app.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, db: Session = Depends(get_db)):
    """Get specific job details with Celery task status"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job_response = JobResponse.from_orm(job)
    
    # Try to get Celery task status
    try:
        from celery.result import AsyncResult
        # This would require storing task_id in database for full implementation
        # For now, we'll use the job status from database
        pass
    except:
        pass
    
    return job_response

# Other endpoints remain the same...
@app.get("/jobs", response_model=List[JobResponse])
async def get_jobs(
    limit: int = 50,
    offset: int = 0,
    status: Optional[str] = None,
    db: Session = Depends(get_db)
):
    """Get jobs with pagination and filtering"""
    query = db.query(Job).order_by(desc(Job.created_at))
    
    if status:
        query = query.filter(Job.status == status)
    
    jobs = query.offset(offset).limit(limit).all()
    return jobs

@app.get("/jobs/{job_id}/logs")
async def get_job_logs(job_id: str, db: Session = Depends(get_db)):
    """Get job logs"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    return {
        "job_id": job_id,
        "logs": job.logs or "No logs available yet",
        "status": job.status,
        "error_message": job.error_message
    }

@app.delete("/jobs/{job_id}")
async def delete_job(job_id: str, db: Session = Depends(get_db)):
    """Delete a job"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status in [JobStatus.RUNNING]:
        raise HTTPException(status_code=400, detail="Cannot delete running job. Cancel it first.")
    
    db.delete(job)
    db.commit()
    
    return {"message": "Job deleted successfully"}

@app.get("/stats", response_model=JobStats)
async def get_stats(db: Session = Depends(get_db)):
    """Get job statistics"""
    total_jobs = db.query(Job).count()
    queued_jobs = db.query(Job).filter(Job.status == JobStatus.QUEUED).count()
    running_jobs = db.query(Job).filter(Job.status == JobStatus.RUNNING).count()
    success_jobs = db.query(Job).filter(Job.status == JobStatus.SUCCESS).count()
    failed_jobs = db.query(Job).filter(Job.status == JobStatus.FAILED).count()
    
    return JobStats(
        total_jobs=total_jobs,
        queued_jobs=queued_jobs,
        running_jobs=running_jobs,
        success_jobs=success_jobs,
        failed_jobs=failed_jobs
    )

@app.post("/jobs/{job_id}/cancel")
async def cancel_job(job_id: str, db: Session = Depends(get_db)):
    """Cancel a running or queued job"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status in [JobStatus.SUCCESS, JobStatus.FAILED]:
        raise HTTPException(status_code=400, detail="Cannot cancel completed job")
    
    # TODO: Cancel Celery task if running
    job.status = JobStatus.CANCELLED
    job.completed_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Job cancelled successfully"}

# Celery monitoring endpoints
@app.get("/celery/status")
async def celery_status():
    """Get Celery worker status"""
    try:
        inspect = celery_app.control.inspect()
        stats = inspect.stats()
        active = inspect.active()
        
        return {
            "workers": stats,
            "active_tasks": active,
            "broker_url": celery_app.conf.broker_url
        }
    except Exception as e:
        return {"error": str(e), "status": "unavailable"}

@app.get("/debug/users")
async def debug_users():
    """Debug endpoint to see registered users"""
    return {
        "registered_users": list(registered_users.keys()),
        "user_count": len(registered_users),
        "users_detail": {username: {"email": data["email"], "is_admin": data["is_admin"]} 
                        for username, data in registered_users.items()}
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
