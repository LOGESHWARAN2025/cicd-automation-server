from pydantic import BaseModel, EmailStr, validator
from typing import Optional, List
from datetime import datetime
from enum import Enum
import uuid

class JobStatus(str, Enum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    CANCELLED = "cancelled"

class LogLevel(str, Enum):
    DEBUG = "DEBUG"
    INFO = "INFO"
    WARNING = "WARNING"
    ERROR = "ERROR"

# Job Models
class JobCreate(BaseModel):
    repository_url: str
    branch: str = "main"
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
    error_message: Optional[str]
    celery_task_id: Optional[str]

    class Config:
        from_attributes = True

class JobLogEntry(BaseModel):
    id: int
    job_id: str
    timestamp: datetime
    level: LogLevel
    message: str
    step: Optional[str]

    class Config:
        from_attributes = True

class JobLogsResponse(BaseModel):
    logs: List[JobLogEntry]
    total: int
    page: int
    size: int
    pages: int

class JobStats(BaseModel):
    total_jobs: int
    queued_jobs: int
    running_jobs: int
    success_jobs: int
    failed_jobs: int
    cancelled_jobs: int

# Pagination Models
class PaginationParams(BaseModel):
    page: int = 1
    size: int = 20

    @validator('page')
    def validate_page(cls, v):
        return max(1, v)

    @validator('size')
    def validate_size(cls, v):
        return min(100, max(1, v))

class PaginatedResponse(BaseModel):
    items: List[JobResponse]
    total: int
    page: int
    size: int
    pages: int

# Authentication Models
class UserCreate(BaseModel):
    username: str
    email: EmailStr
    password: str

    @validator('username')
    def validate_username(cls, v):
        if len(v) < 3:
            raise ValueError('Username must be at least 3 characters')
        return v

    @validator('password')
    def validate_password(cls, v):
        if len(v) < 8:
            raise ValueError('Password must be at least 8 characters')
        return v

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    is_active: bool
    is_admin: bool
    created_at: datetime
    last_login: Optional[datetime]

    class Config:
        from_attributes = True

class UserLogin(BaseModel):
    username: str
    password: str

class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int

class ApiKeyCreate(BaseModel):
    name: str

class ApiKeyResponse(BaseModel):
    id: str
    name: str
    key: str  # Only returned on creation
    created_at: datetime

class ApiKeyList(BaseModel):
    id: str
    name: str
    is_active: bool
    created_at: datetime
    last_used: Optional[datetime]

    class Config:
        from_attributes = True

# Webhook Models
class WebhookPayload(BaseModel):
    repository: dict
    ref: str
    head_commit: Optional[dict] = None
    pusher: Optional[dict] = None

# Task Models
class TaskStatus(BaseModel):
    task_id: str
    status: str
    current: int
    total: int
    message: str

class JobFilters(BaseModel):
    status: Optional[JobStatus] = None
    repository_url: Optional[str] = None
    branch: Optional[str] = None
    author: Optional[str] = None
    date_from: Optional[datetime] = None
    date_to: Optional[datetime] = None
