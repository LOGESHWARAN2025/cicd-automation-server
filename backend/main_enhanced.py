from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, Request, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer
from sqlalchemy.orm import Session
from sqlalchemy import desc, and_, or_
from typing import List, Optional
import uuid
from datetime import datetime
import os
from fastapi.responses import FileResponse, Response

from database_postgres import get_db, Job, JobLog, User, JobStatus, PaginationParams, paginate_query
from models_enhanced import (
    JobCreate, JobResponse, WebhookPayload, JobStats, 
    UserCreate, UserResponse, UserLogin, Token, 
    ApiKeyCreate, ApiKeyResponse, ApiKeyList,
    JobLogsResponse, PaginatedResponse, JobFilters,
    TaskStatus
)
from auth import auth_service, get_current_user, get_current_admin_user, get_current_user_optional
from webhook_security import webhook_security, rate_limiter
from celery_app import celery_app
from tasks import execute_job, cancel_job, cleanup_old_jobs

app = FastAPI(
    title="CI/CD Automation Server - Enterprise Edition",
    description="Scalable CI/CD automation server with Redis queues, PostgreSQL, and authentication",
    version="2.0.0"
)

# CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://localhost:3001"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

security = HTTPBearer()

@app.get("/")
async def root():
    """Health check endpoint"""
    return {
        "message": "CI/CD Automation Server - Enterprise Edition",
        "version": "2.0.0",
        "status": "running",
        "features": {
            "redis_queues": True,
            "postgresql": True,
            "authentication": True,
            "pagination": True,
            "real_time_logs": True
        }
    }

# Favicon to avoid 404 spam in logs
@app.get("/favicon.ico")
async def favicon():
    """Serve favicon if available, otherwise return 204 (no content)."""
    static_favicon = os.path.join(os.path.dirname(__file__), "static", "favicon.ico")
    if os.path.exists(static_favicon):
        return FileResponse(static_favicon)
    return Response(status_code=204)

# Authentication Endpoints
@app.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """Register a new user"""
    # Check if user exists
    existing_user = db.query(User).filter(
        or_(User.username == user_data.username, User.email == user_data.email)
    ).first()
    
    if existing_user:
        raise HTTPException(status_code=400, detail="Username or email already registered")
    
    # Create new user
    hashed_password = auth_service.get_password_hash(user_data.password)
    db_user = User(
        username=user_data.username,
        email=user_data.email,
        hashed_password=hashed_password
    )
    
    db.add(db_user)
    db.commit()
    db.refresh(db_user)
    
    return db_user

@app.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin, db: Session = Depends(get_db)):
    """Login and get access token"""
    user = auth_service.authenticate_user(db, user_credentials.username, user_credentials.password)
    if not user:
        raise HTTPException(
            status_code=401,
            detail="Incorrect username or password"
        )
    
    # Update last login
    user.last_login = datetime.utcnow()
    db.commit()
    
    # Create access token
    access_token = auth_service.create_access_token(data={"sub": user.username})
    
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": 1800  # 30 minutes
    }

@app.post("/auth/api-keys", response_model=ApiKeyResponse)
async def create_api_key(
    api_key_data: ApiKeyCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new API key"""
    api_key, db_api_key = auth_service.create_api_key(db, str(current_user.id), api_key_data.name)
    
    return ApiKeyResponse(
        id=str(db_api_key.id),
        name=db_api_key.name,
        key=api_key,
        created_at=db_api_key.created_at
    )

@app.get("/auth/api-keys", response_model=List[ApiKeyList])
async def list_api_keys(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List user's API keys"""
    api_keys = db.query(ApiKey).filter(ApiKey.user_id == current_user.id).all()
    return api_keys

# Webhook Endpoint
@app.post("/webhook")
async def webhook_handler(
    request: Request,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_current_user_optional)
):
    """Handle Git webhook events with security validation"""
    try:
        # Rate limiting check
        client_ip = request.client.host
        if not rate_limiter.is_allowed(client_ip):
            raise HTTPException(status_code=429, detail="Rate limit exceeded")
        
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
            raise HTTPException(status_code=400, detail="Repository URL not found")
        
        # Create new job
        job = Job(
            repository_url=repo_url,
            branch=branch,
            commit_hash=head_commit.get("id", ""),
            commit_message=head_commit.get("message", ""),
            author=pusher.get("name", "") or head_commit.get("author", {}).get("name", ""),
            status=JobStatus.QUEUED
        )
        
        db.add(job)
        db.commit()
        db.refresh(job)
        
        # Queue job with Celery
        task = execute_job.delay(str(job.id))
        job.celery_task_id = task.id
        db.commit()
        
        return {
            "message": "Webhook received successfully",
            "job_id": str(job.id),
            "task_id": task.id,
            "status": "queued",
            "repository": repo_url,
            "branch": branch
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Webhook processing failed: {str(e)}")

# Job Management Endpoints
@app.post("/jobs", response_model=JobResponse)
async def create_job(
    job_data: JobCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new CI/CD job"""
    job = Job(
        repository_url=job_data.repository_url,
        branch=job_data.branch,
        commit_hash=job_data.commit_hash,
        commit_message=job_data.commit_message,
        author=job_data.author or current_user.username
    )
    
    db.add(job)
    db.commit()
    db.refresh(job)
    
    # Queue job with Celery
    task = execute_job.delay(str(job.id))
    job.celery_task_id = task.id
    db.commit()
    
    return job

@app.get("/jobs", response_model=PaginatedResponse)
async def get_jobs(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    status: Optional[JobStatus] = None,
    repository_url: Optional[str] = None,
    branch: Optional[str] = None,
    author: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Get jobs with pagination and filtering"""
    query = db.query(Job)
    
    # Apply filters
    if status:
        query = query.filter(Job.status == status)
    if repository_url:
        query = query.filter(Job.repository_url.ilike(f"%{repository_url}%"))
    if branch:
        query = query.filter(Job.branch == branch)
    if author:
        query = query.filter(Job.author.ilike(f"%{author}%"))
    
    # Order by creation date (newest first)
    query = query.order_by(desc(Job.created_at))
    
    # Apply pagination
    pagination = PaginationParams(page=page, size=size)
    result = paginate_query(query, pagination)
    
    return PaginatedResponse(**result)

@app.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(
    job_id: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Get specific job details"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    return job

@app.get("/jobs/{job_id}/logs", response_model=JobLogsResponse)
async def get_job_logs(
    job_id: str,
    page: int = Query(1, ge=1),
    size: int = Query(50, ge=1, le=200),
    level: Optional[str] = None,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Get job logs with pagination"""
    # Verify job exists
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    query = db.query(JobLog).filter(JobLog.job_id == job_id)
    
    if level:
        query = query.filter(JobLog.level == level.upper())
    
    query = query.order_by(JobLog.timestamp)
    
    pagination = PaginationParams(page=page, size=size)
    result = paginate_query(query, pagination)
    
    return JobLogsResponse(
        logs=result["items"],
        total=result["total"],
        page=result["page"],
        size=result["size"],
        pages=result["pages"]
    )

@app.get("/jobs/{job_id}/status", response_model=TaskStatus)
async def get_job_status(
    job_id: str,
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Get real-time job status from Celery"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.celery_task_id:
        task_result = celery_app.AsyncResult(job.celery_task_id)
        return TaskStatus(
            task_id=job.celery_task_id,
            status=task_result.status,
            current=task_result.info.get("current", 0) if task_result.info else 0,
            total=task_result.info.get("total", 100) if task_result.info else 100,
            message=task_result.info.get("status", "Processing") if task_result.info else "Processing"
        )
    
    return TaskStatus(
        task_id="",
        status=job.status.value,
        current=100 if job.status in [JobStatus.SUCCESS, JobStatus.FAILED, JobStatus.CANCELLED] else 0,
        total=100,
        message=f"Job {job.status.value}"
    )

@app.post("/jobs/{job_id}/cancel")
async def cancel_job_endpoint(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel a running job"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    if job.status not in [JobStatus.QUEUED, JobStatus.RUNNING]:
        raise HTTPException(status_code=400, detail="Job cannot be cancelled")
    
    # Cancel via Celery task
    result = cancel_job.delay(job_id)
    return {"message": "Job cancellation requested", "task_id": result.id}

@app.delete("/jobs/{job_id}")
async def delete_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a job and its logs"""
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # Only allow deletion of completed jobs
    if job.status in [JobStatus.RUNNING, JobStatus.QUEUED]:
        raise HTTPException(status_code=400, detail="Cannot delete running or queued jobs")
    
    # Delete associated logs
    db.query(JobLog).filter(JobLog.job_id == job_id).delete()
    
    # Delete job
    db.delete(job)
    db.commit()
    
    return {"message": "Job deleted successfully"}

@app.get("/stats", response_model=JobStats)
async def get_stats(
    current_user: Optional[User] = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Get job statistics"""
    total_jobs = db.query(Job).count()
    queued_jobs = db.query(Job).filter(Job.status == JobStatus.QUEUED).count()
    running_jobs = db.query(Job).filter(Job.status == JobStatus.RUNNING).count()
    success_jobs = db.query(Job).filter(Job.status == JobStatus.SUCCESS).count()
    failed_jobs = db.query(Job).filter(Job.status == JobStatus.FAILED).count()
    cancelled_jobs = db.query(Job).filter(Job.status == JobStatus.CANCELLED).count()
    
    return JobStats(
        total_jobs=total_jobs,
        queued_jobs=queued_jobs,
        running_jobs=running_jobs,
        success_jobs=success_jobs,
        failed_jobs=failed_jobs,
        cancelled_jobs=cancelled_jobs
    )

# Admin Endpoints
@app.post("/admin/cleanup")
async def trigger_cleanup(
    current_user: User = Depends(get_current_admin_user)
):
    """Trigger cleanup of old jobs (Admin only)"""
    task = cleanup_old_jobs.delay()
    return {"message": "Cleanup task started", "task_id": task.id}

@app.get("/admin/users", response_model=List[UserResponse])
async def list_users(
    current_user: User = Depends(get_current_admin_user),
    db: Session = Depends(get_db)
):
    """List all users (Admin only)"""
    users = db.query(User).all()
    return users

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
