from sqlalchemy import create_engine, Column, Integer, String, DateTime, Text, Enum, Boolean
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import datetime
import enum
import os

# Create database directory if it doesn't exist
os.makedirs("data", exist_ok=True)

# Database configuration
SQLALCHEMY_DATABASE_URL = "sqlite:///./data/cicd.db"
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class JobStatus(enum.Enum):
    QUEUED = "queued"
    RUNNING = "running"
    SUCCESS = "success"
    FAILED = "failed"
    CANCELLED = "cancelled"

class Job(Base):
    __tablename__ = "jobs"
    
    id = Column(String, primary_key=True, index=True)
    repository_url = Column(String, nullable=False)
    branch = Column(String, nullable=False)
    commit_hash = Column(String, nullable=True)
    commit_message = Column(Text, nullable=True)
    author = Column(String, nullable=True)
    status = Column(Enum(JobStatus), default=JobStatus.QUEUED)
    created_at = Column(DateTime, default=datetime.utcnow)
    started_at = Column(DateTime, nullable=True)
    completed_at = Column(DateTime, nullable=True)
    logs = Column(Text, default="")
    error_message = Column(Text, nullable=True)
    is_deployment = Column(Boolean, default=False)  # Track if this is a deployment job
    parent_job_id = Column(String, nullable=True)   # Reference to original job being deployed

# Create tables
Base.metadata.create_all(bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
