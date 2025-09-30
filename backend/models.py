from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from database import JobStatus

class JobCreate(BaseModel):
    repository_url: str
    branch: str
    commit_hash: Optional[str] = None
    commit_message: Optional[str] = None
    author: Optional[str] = None

class JobResponse(BaseModel):
    id: str
    repository_url: str
    branch: str
    commit_hash: Optional[str]
    commit_message: Optional[str]
    author: Optional[str]
    status: JobStatus
    created_at: datetime
    started_at: Optional[datetime]
    completed_at: Optional[datetime]
    logs: str
    error_message: Optional[str]

    class Config:
        from_attributes = True

class WebhookPayload(BaseModel):
    repository: dict
    ref: str
    head_commit: Optional[dict] = None
    pusher: Optional[dict] = None

class JobStats(BaseModel):
    total_jobs: int
    queued_jobs: int
    running_jobs: int
    success_jobs: int
    failed_jobs: int
