import uuid
import json
import os
from datetime import datetime, timedelta
from fastapi import FastAPI, HTTPException, Depends, BackgroundTasks, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from pydantic import BaseModel
from typing import Optional, List
import asyncio
import logging
from fastapi.responses import FileResponse, Response

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

from database import get_db, Job, JobStatus
from models import JobCreate, JobResponse, WebhookPayload, JobStats
from job_runner import job_runner
from webhook_security import webhook_security, rate_limiter
from deployment_settings_db import DeploymentSettingsDB, DeploymentSetting
from deployment_connector import deployment_connector

# Simple authentication models for basic login
from pydantic import BaseModel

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

# User storage file
USERS_FILE = "data/users.json"

# Ensure data directory exists
os.makedirs("data", exist_ok=True)

# Load users from file or create default users
def load_users():
    if os.path.exists(USERS_FILE):
        try:
            with open(USERS_FILE, 'r') as f:
                return json.load(f)
        except (json.JSONDecodeError, FileNotFoundError):
            pass
    
    # Default users if file doesn't exist
    default_users = {
        "admin": {"password": "admin123", "email": "admin@cicd.local", "is_admin": True},
        "user": {"password": "user123", "email": "user@cicd.local", "is_admin": False},
        "lokesh": {"password": "lokesh123", "email": "lokesh@cicd.local", "is_admin": False},
        "Lokesh": {"password": "lokesh123", "email": "lokesh@cicd.local", "is_admin": False}
    }
    save_users(default_users)
    return default_users

def save_users(users_dict):
    with open(USERS_FILE, 'w') as f:
        json.dump(users_dict, f, indent=2)

# Load users on startup
registered_users = load_users()

# Authentication helper functions
def get_current_user_from_token(token: str):
    """Extract user info from token"""
    if token.startswith("simple_token_"):
        username = token.split("_")[2]
        if username in registered_users:
            user_data = registered_users[username]
            return {
                "username": username,
                "email": user_data["email"],
                "is_admin": user_data["is_admin"]
            }
    return None

def require_admin(request: Request):
    """Require admin privileges"""
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    
    token = auth_header.split(" ")[1]
    user = get_current_user_from_token(token)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    if not user["is_admin"]:
        raise HTTPException(status_code=403, detail="Admin privileges required")
    
    return user

def require_auth(request: Request):
    """Require authentication (any user)"""
    auth_header = request.headers.get("authorization")
    if not auth_header or not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Authentication required")
    
    token = auth_header.split(" ")[1]
    user = get_current_user_from_token(token)
    
    if not user:
        raise HTTPException(status_code=401, detail="Invalid token")
    
    return user

app = FastAPI(
    title="CI/CD Automation Server",
    description="A comprehensive CI/CD automation server with Git integration",
    version="1.0.0"
)

# CORS middleware for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins for development
    allow_credentials=True,
    allow_methods=["*"],  # Allow all methods
    allow_headers=["*"],  # Allow all headers
)

@app.get("/")
async def root():
    return {"message": "CI/CD Automation Server is running", "version": "1.0.0"}

# Favicon to avoid 404 spam in logs
@app.get("/favicon.ico")
async def favicon():
    """Serve favicon if available, otherwise return 204 (no content)."""
    static_favicon = os.path.join(os.path.dirname(__file__), "static", "favicon.ico")
    if os.path.exists(static_favicon):
        return FileResponse(static_favicon)
    return Response(status_code=204)

# Simple authentication endpoints
@app.post("/auth/login", response_model=Token)
async def login(user_credentials: UserLogin):
    """Login endpoint with dynamic user storage"""
    # Use global registered_users dictionary
    if user_credentials.username not in registered_users:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    user = registered_users[user_credentials.username]
    if user["password"] != user_credentials.password:
        raise HTTPException(status_code=401, detail="Invalid username or password")
    
    # Simple token (in production, use proper JWT)
    token = f"simple_token_{user_credentials.username}_{datetime.now().timestamp()}"
    
    return Token(access_token=token, token_type="bearer")

@app.post("/auth/register", response_model=UserResponse)
async def register(user_data: UserCreate):
    """Registration endpoint that actually stores new users"""
    # Check if username already exists in our registered_users dictionary
    if user_data.username in registered_users:
        raise HTTPException(status_code=400, detail="Username already registered")
    
    # Store the new user in our global dictionary
    registered_users[user_data.username] = {
        "password": user_data.password,  # In production, hash this password
        "email": user_data.email,
        "is_admin": False  # New users are not admin by default
    }
    
    # Save to file for persistence
    save_users(registered_users)
    
    # Return the created user info
    return UserResponse(
        username=user_data.username,
        email=user_data.email,
        is_admin=False
    )

@app.get("/auth/me", response_model=UserResponse)
async def get_current_user(request: Request):
    """Get current user info - simplified for demo"""
    # Get token from Authorization header
    auth_header = request.headers.get("Authorization", "")
    
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Invalid authorization header")
    
    token = auth_header.replace("Bearer ", "")
    
    # Extract username from token (format: simple_token_username_timestamp)
    try:
        token_parts = token.split("_")
        if len(token_parts) >= 3 and token_parts[0] == "simple" and token_parts[1] == "token":
            username = token_parts[2]
            
            # Check if user exists in registered_users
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
    """Get user API keys - simplified for demo"""
    # Return empty list for demo
    return []

@app.post("/auth/api-keys")
async def create_api_key():
    """Create API key - simplified for demo"""
    # Return mock API key for demo
    return {
        "id": "demo-key-id",
        "name": "Demo Key",
        "key": "demo_api_key_12345",
        "created_at": "2024-01-01T00:00:00Z"
    }

@app.post("/webhook")
async def webhook_handler(
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Handle Git webhook events with security validation"""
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
        
        # Parse branch from ref (refs/heads/main -> main)
        branch = ref.split("/")[-1] if ref else "main"
        
        # Extract repository URL
        repo_url = repository.get("clone_url") or repository.get("git_url", "")
        if not repo_url:
            raise HTTPException(status_code=400, detail="Repository URL not found in payload")
        
        # Create new job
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
        
        # Start job execution in background
        background_tasks.add_task(job_runner.execute_job, job_id)
        
        return {
            "message": "Webhook received successfully",
            "job_id": job_id,
            "status": "queued",
            "repository": repo_url,
            "branch": branch,
            "security": "validated"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Webhook processing failed: {str(e)}")

@app.post("/jobs", response_model=JobResponse)
async def create_job(
    job_data: JobCreate,
    request: Request,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db)
):
    """Manually create a new CI/CD job"""
    current_user = require_auth(request)
    
    job_id = str(uuid.uuid4())
    job = Job(
        id=job_id,
        repository_url=job_data.repository_url,
        branch=job_data.branch,
        commit_hash=job_data.commit_hash,
        commit_message=job_data.commit_message,
        author=current_user["username"],  # Set author to current authenticated user
        status=JobStatus.QUEUED,
        created_at=datetime.utcnow()
    )
    
    db.add(job)
    db.commit()
    
    # Start job execution in background
    background_tasks.add_task(job_runner.execute_job, job_id)
    
    return job

@app.get("/jobs", response_model=List[JobResponse])
async def get_jobs(
    request: Request,
    limit: int = 50,
    offset: int = 0,
    status: Optional[JobStatus] = None,
    db: Session = Depends(get_db)
):
    """Get jobs with user-based filtering"""
    current_user = require_auth(request)
    
    query = db.query(Job)
    if status:
        query = query.filter(Job.status == status)
    
    # If not admin, only show jobs created by this user
    if not current_user["is_admin"]:
        query = query.filter(Job.author == current_user["username"])
    
    jobs = query.order_by(Job.created_at.desc()).offset(offset).limit(limit).all()
    return jobs

@app.get("/jobs/{job_id}", response_model=JobResponse)
async def get_job(job_id: str, request: Request, db: Session = Depends(get_db)):
    """Get specific job details with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow access to own jobs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only view your own jobs")
    
    return job

@app.get("/jobs/{job_id}/logs")
async def get_job_logs(job_id: str, request: Request, db: Session = Depends(get_db)):
    """Get job logs with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow access to own job logs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only view logs for your own jobs")
    
    return {
        "job_id": job_id,
        "logs": job.logs,
        "status": job.status,
        "created_at": job.created_at,
        "started_at": job.started_at,
        "completed_at": job.completed_at
    }

@app.delete("/jobs/{job_id}")
async def delete_job(job_id: str, request: Request, db: Session = Depends(get_db)):
    """Delete a job with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow deletion of own jobs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only delete your own jobs")
    
    # Only allow deletion of completed jobs
    if job.status in [JobStatus.RUNNING, JobStatus.QUEUED]:
        raise HTTPException(status_code=400, detail="Cannot delete running or queued jobs")
    
    db.delete(job)
    db.commit()
    
    return {"message": "Job deleted successfully"}

@app.get("/stats", response_model=JobStats)
async def get_stats(request: Request, db: Session = Depends(get_db)):
    """Get job statistics with user-based filtering"""
    current_user = require_auth(request)
    
    # Base query
    query = db.query(Job)
    
    # If not admin, only show stats for user's own jobs
    if not current_user["is_admin"]:
        query = query.filter(Job.author == current_user["username"])
    
    total_jobs = query.count()
    queued_jobs = query.filter(Job.status == JobStatus.QUEUED).count()
    running_jobs = query.filter(Job.status == JobStatus.RUNNING).count()
    success_jobs = query.filter(Job.status == JobStatus.SUCCESS).count()
    failed_jobs = query.filter(Job.status == JobStatus.FAILED).count()
    
    return JobStats(
        total_jobs=total_jobs,
        queued_jobs=queued_jobs,
        running_jobs=running_jobs,
        success_jobs=success_jobs,
        failed_jobs=failed_jobs
    )

@app.post("/jobs/{job_id}/cancel")
async def cancel_job(job_id: str, request: Request, db: Session = Depends(get_db)):
    """Cancel a running or queued job with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow cancelling own jobs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only cancel your own jobs")
    
    if job.status == JobStatus.CANCELLED:
        raise HTTPException(status_code=400, detail="Job is already cancelled")
    
    job.status = JobStatus.CANCELLED
    job.completed_at = datetime.utcnow()
    db.commit()
    
    return {"message": "Job cancelled successfully"}

@app.post("/jobs/{job_id}/rerun")
async def rerun_job(job_id: str, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Rerun a cancelled or failed job with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow rerunning own jobs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only rerun your own jobs")
    
    if job.status in [JobStatus.QUEUED, JobStatus.RUNNING]:
        raise HTTPException(status_code=400, detail="Job is already running or queued")
    
    # Reset job status and timestamps
    job.status = JobStatus.QUEUED
    job.started_at = None
    job.completed_at = None
    job.logs = ""
    job.error_message = ""
    job.created_at = datetime.utcnow()  # Update creation time for rerun
    
    db.commit()
    
    # Start the job in background
    background_tasks.add_task(job_runner.execute_job, job.id)
    
    return {"message": "Job rerun started successfully", "job_id": job_id}

@app.post("/jobs/{job_id}/trigger")
async def trigger_job(job_id: str, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Manually trigger a stuck job in QUEUED state with access control"""
    current_user = require_auth(request)
    
    job = db.query(Job).filter(Job.id == job_id).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    
    # If not admin, only allow triggering own jobs
    if not current_user["is_admin"] and job.author != current_user["username"]:
        raise HTTPException(status_code=403, detail="Access denied: You can only trigger your own jobs")
    
    if job.status != JobStatus.QUEUED:
        raise HTTPException(status_code=400, detail=f"Job is not in queued state (current: {job.status})")
    
    # Trigger the job execution
    background_tasks.add_task(job_runner.execute_job, job.id)
    
    return {"message": "Job triggered successfully", "job_id": job_id}

@app.post("/jobs/{job_id}/deploy")
async def deploy_job(job_id: str, request: Request, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Deploy a successful job - creates a new deployment job"""
    try:
        current_user = require_auth(request)
        
        # Get the original job
        original_job = db.query(Job).filter(Job.id == job_id).first()
        if not original_job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # If not admin, only allow deploying own jobs
        if not current_user["is_admin"] and original_job.author != current_user["username"]:
            raise HTTPException(status_code=403, detail="Access denied: You can only deploy your own jobs")
        
        # Only allow deploying successful jobs
        if original_job.status != JobStatus.SUCCESS:
            raise HTTPException(status_code=400, detail=f"Can only deploy successful jobs (current status: {original_job.status})")
        
        # Prevent deploying deployment jobs using the proper field
        if hasattr(original_job, 'is_deployment') and original_job.is_deployment:
            raise HTTPException(status_code=400, detail="Cannot deploy a deployment job. This job is already a deployment job created from another job.")
        
        # Also check commit message for backward compatibility
        if original_job.commit_message and "🚀 DEPLOYMENT:" in original_job.commit_message:
            raise HTTPException(status_code=400, detail="Cannot deploy a deployment job. This job is already a deployment job created from another job.")
        
        # Check for recent deployment jobs to prevent rapid deployments (rate limiting)
        recent_deployments = db.query(Job).filter(
            Job.author == current_user["username"],
            Job.is_deployment == True,
            Job.created_at > datetime.utcnow() - timedelta(minutes=1)  # Within last minute
        ).count()
        
        if recent_deployments >= 3:  # Max 3 deployments per minute
            raise HTTPException(status_code=429, detail="Too many deployments. Please wait before creating another deployment job.")
        
        # Get clean commit message
        original_commit = original_job.commit_message or "No commit message"
        
        # Create a new deployment job based on the original
        new_job_id = str(uuid.uuid4())
        new_job = Job(
            id=new_job_id,
            repository_url=original_job.repository_url,
            branch=original_job.branch,
            commit_hash=original_job.commit_hash,
            commit_message=f"🚀 DEPLOYMENT: {original_commit}",
            author=current_user["username"],
            status=JobStatus.QUEUED,
            created_at=datetime.utcnow(),
            is_deployment=True,
            parent_job_id=job_id
        )
        
        db.add(new_job)
        db.commit()
        db.refresh(new_job)
        
        # Add deployment job to background tasks
        background_tasks.add_task(job_runner.execute_job, new_job_id)
        
        return {
            "message": "Deployment job created successfully", 
            "deployment_job_id": new_job_id,
            "original_job_id": job_id,
            "status": "queued"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in deploy_job: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.post("/jobs/{job_id}/deploy-to-target")
async def deploy_job_to_specific_target(
    job_id: str, 
    request: Request, 
    background_tasks: BackgroundTasks,
    deployment_target_id: Optional[str] = None,
    environment: str = "production",
    db: Session = Depends(get_db)
):
    """Deploy a job to a specific deployment target with verification"""
    try:
        current_user = require_auth(request)
        
        # Get the job
        job = db.query(Job).filter(Job.id == job_id).first()
        if not job:
            raise HTTPException(status_code=404, detail="Job not found")
        
        # Access control
        if not current_user["is_admin"] and job.author != current_user["username"]:
            raise HTTPException(status_code=403, detail="Access denied: You can only deploy your own jobs")
        
        # Only allow deploying successful jobs
        if job.status != JobStatus.SUCCESS:
            raise HTTPException(status_code=400, detail=f"Can only deploy successful jobs (current status: {job.status})")
        
        # Create deployment job
        deployment_job_id = str(uuid.uuid4())
        deployment_job = Job(
            id=deployment_job_id,
            repository_url=job.repository_url,
            branch=job.branch,
            commit_hash=job.commit_hash,
            commit_message=f"🚀 TARGETED DEPLOYMENT: {job.commit_message or 'No commit message'}",
            author=current_user["username"],
            status=JobStatus.QUEUED,
            created_at=datetime.utcnow(),
            is_deployment=True,
            parent_job_id=job_id
        )
        
        db.add(deployment_job)
        db.commit()
        db.refresh(deployment_job)
        
        # Execute deployment to specific target
        async def deploy_to_target():
            result = await deployment_connector.deploy_job_to_target(
                deployment_job, 
                db, 
                deployment_target_id, 
                environment
            )
            
            # Update job status based on deployment result
            if result['success']:
                deployment_job.status = JobStatus.SUCCESS
                deployment_job.completed_at = datetime.utcnow()
            else:
                deployment_job.status = JobStatus.FAILED
                deployment_job.completed_at = datetime.utcnow()
                deployment_job.error_message = result.get('error', 'Deployment failed')
            
            db.commit()
        
        # Add to background tasks
        background_tasks.add_task(deploy_to_target)
        
        return {
            "message": "Targeted deployment started successfully",
            "deployment_job_id": deployment_job_id,
            "original_job_id": job_id,
            "target_id": deployment_target_id,
            "environment": environment,
            "status": "queued"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error in deploy_job_to_specific_target: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")

@app.get("/deployment-targets")
async def get_available_deployment_targets(request: Request):
    """Get available deployment targets for the current user"""
    try:
        current_user = require_auth(request)
        username = current_user["username"]
        
        # Get user's deployment settings
        settings = deployment_db.get_deployment_settings(username)
        
        # Group by environment
        targets_by_env = {}
        for setting in settings:
            env = setting.get('environment', 'unknown')
            if env not in targets_by_env:
                targets_by_env[env] = []
            
            targets_by_env[env].append({
                'id': setting.get('id'),
                'name': setting.get('name'),
                'type': setting.get('type'),
                'host': setting.get('host'),
                'port': setting.get('port'),
                'deployment_id': setting.get('deployment_id'),
                'status': setting.get('status', 'active')
            })
        
        return {
            "success": True,
            "targets_by_environment": targets_by_env,
            "total_targets": len(settings)
        }
        
    except Exception as e:
        logger.error(f"Error getting deployment targets for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving deployment targets: {str(e)}")

@app.post("/deployment-targets/{target_id}/test-connection")
async def test_deployment_target_connection(target_id: str, request: Request):
    """Test connection to a specific deployment target"""
    try:
        current_user = require_auth(request)
        username = current_user["username"]
        
        # Get user's deployment settings
        settings = deployment_db.get_deployment_settings(username)
        
        # Find the specific target
        target = None
        for setting in settings:
            if setting.get('id') == target_id:
                target = setting
                break
        
        if not target:
            raise HTTPException(status_code=404, detail="Deployment target not found")
        
        # Test connection using deployment connector
        validation_result = await deployment_connector._validate_deployment_target(target)
        
        return {
            "success": validation_result['valid'],
            "target_name": target.get('name'),
            "target_type": target.get('type'),
            "host": target.get('host'),
            "message": "Connection successful" if validation_result['valid'] else validation_result.get('error'),
            "error": validation_result.get('error') if not validation_result['valid'] else None
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error testing deployment target {target_id}: {e}")
        raise HTTPException(status_code=500, detail=f"Error testing deployment target: {str(e)}")

@app.get("/admin/users")
async def get_all_users(request: Request):
    """Get all users - ADMIN ONLY"""
    admin_user = require_admin(request)
    return {
        "users": [
            {
                "username": username,
                "email": data["email"],
                "is_admin": data["is_admin"]
            }
            for username, data in registered_users.items()
        ],
        "total_count": len(registered_users)
    }

@app.get("/admin/jobs")
async def get_all_jobs_admin(request: Request, db: Session = Depends(get_db)):
    """Get all jobs for admin view - ADMIN ONLY"""
    admin_user = require_admin(request)
    jobs = db.query(Job).order_by(Job.created_at.desc()).all()
    return jobs

@app.delete("/admin/users/{username}")
async def delete_user(username: str, request: Request):
    """Delete a user - ADMIN ONLY"""
    admin_user = require_admin(request)
    
    # Prevent admin from deleting themselves
    if username == admin_user["username"]:
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    
    # Check if user exists
    if username not in registered_users:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Remove user from registered_users
    del registered_users[username]
    
    # Save updated users to file
    save_users(registered_users)
    
    return {"message": f"User '{username}' deleted successfully"}

@app.put("/admin/users/{username}/toggle-admin")
async def toggle_admin_status(username: str, request: Request):
    """Toggle admin status of a user - ADMIN ONLY"""
    admin_user = require_admin(request)
    
    # Prevent admin from changing their own status
    if username == admin_user["username"]:
        raise HTTPException(status_code=400, detail="Cannot modify your own admin status")
    
    # Check if user exists
    if username not in registered_users:
        raise HTTPException(status_code=404, detail="User not found")
    
    # Toggle admin status
    registered_users[username]["is_admin"] = not registered_users[username]["is_admin"]
    
    # Save updated users to file
    save_users(registered_users)
    
    new_status = "admin" if registered_users[username]["is_admin"] else "user"
    return {"message": f"User '{username}' is now a {new_status}", "is_admin": registered_users[username]["is_admin"]}

# Initialize deployment settings database
deployment_db = DeploymentSettingsDB()

@app.get("/deployment-settings")
async def get_deployment_settings(request: Request):
    """Get deployment settings for current user"""
    current_user = require_auth(request)
    username = current_user["username"]
    
    try:
        settings = deployment_db.get_deployment_settings(username)
        return {
            "success": True,
            "settings": settings,
            "count": len(settings)
        }
    except Exception as e:
        logger.error(f"Error getting deployment settings for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error retrieving deployment settings: {str(e)}")

@app.post("/deployment-settings")
async def create_deployment_setting(request: Request, setting: DeploymentSetting):
    """Create a new deployment setting"""
    current_user = require_auth(request)
    username = current_user["username"]
    
    # Set the username from authenticated user
    setting.username = username
    
    try:
        setting_id = deployment_db.create_deployment_setting(setting)
        return {
            "success": True,
            "message": "Deployment setting created successfully",
            "setting_id": setting_id
        }
    except Exception as e:
        logger.error(f"Error creating deployment setting for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error creating deployment setting: {str(e)}")

@app.put("/deployment-settings/{setting_id}")
async def update_deployment_setting(request: Request, setting_id: str, setting: DeploymentSetting):
    """Update a deployment setting"""
    current_user = require_auth(request)
    username = current_user["username"]
    
    # Set the username from authenticated user
    setting.username = username
    
    try:
        updated = deployment_db.update_deployment_setting(setting_id, setting)
        if not updated:
            raise HTTPException(status_code=404, detail="Deployment setting not found")
        
        return {
            "success": True,
            "message": "Deployment setting updated successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error updating deployment setting {setting_id} for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error updating deployment setting: {str(e)}")

@app.delete("/deployment-settings/{setting_id}")
async def delete_deployment_setting(request: Request, setting_id: str):
    """Delete a deployment setting"""
    current_user = require_auth(request)
    username = current_user["username"]
    
    try:
        deleted = deployment_db.delete_deployment_setting(setting_id, username)
        if not deleted:
            raise HTTPException(status_code=404, detail="Deployment setting not found")
        
        return {
            "success": True,
            "message": "Deployment setting deleted successfully"
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error deleting deployment setting {setting_id} for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error deleting deployment setting: {str(e)}")

@app.post("/deployment-settings/migrate")
async def migrate_localStorage_data(request: Request, data: dict):
    """Migrate localStorage deployment settings to database"""
    current_user = require_auth(request)
    username = current_user["username"]
    
    try:
        localStorage_data = data.get("settings", [])
        migrated_count = deployment_db.migrate_localStorage_data(username, localStorage_data)
        
        return {
            "success": True,
            "message": f"Successfully migrated {migrated_count} deployment settings",
            "migrated_count": migrated_count
        }
    except Exception as e:
        logger.error(f"Error migrating localStorage data for {username}: {e}")
        raise HTTPException(status_code=500, detail=f"Error migrating data: {str(e)}")

@app.get("/debug/users")
async def debug_users(request: Request):
    """Debug endpoint to see registered users - ADMIN ONLY"""
    admin_user = require_admin(request)
    return {
        "registered_users": list(registered_users.keys()),
        "user_count": len(registered_users),
        "users_detail": {username: {"email": data["email"], "is_admin": data["is_admin"]} 
                        for username, data in registered_users.items()}
    }

@app.post("/test-email")
async def test_email():
    """Test email notification functionality"""
    try:
        # Import notification service
        import sys
        import os
        sys.path.append(os.path.dirname(__file__))
        from notifications import NotificationService
        
        notification_service = NotificationService()
        
        # Get notification emails from environment
        notification_emails = os.getenv("NOTIFICATION_EMAILS", "")
        if not notification_emails:
            return {
                "success": False, 
                "message": "No notification emails configured. Please set NOTIFICATION_EMAILS in .env file"
            }
        
        # Send test email to first configured email
        test_email = notification_emails.split(",")[0].strip()
        
        success = notification_service.send_email(
            to_email=test_email,
            subject="🧪 CI/CD Server Test Email",
            body="This is a test email from your CI/CD Automation Server!\n\nIf you received this, email notifications are working correctly.",
            html_body="""
            <h2>🧪 CI/CD Server Test Email</h2>
            <p>This is a test email from your <strong>CI/CD Automation Server</strong>!</p>
            <p>If you received this, email notifications are working correctly.</p>
            <hr>
            <p><em>Sent at: {}</em></p>
            """.format(datetime.now().strftime("%Y-%m-%d %H:%M:%S"))
        )
        
        return {
            "success": success, 
            "message": f"Test email {'sent successfully' if success else 'failed'} to {test_email}",
            "recipient": test_email
        }
        
    except Exception as e:
        return {
            "success": False,
            "message": f"Email test failed: {str(e)}"
        }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
