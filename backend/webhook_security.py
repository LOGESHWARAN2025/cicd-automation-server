import hashlib
import hmac
from fastapi import HTTPException, Request
from typing import Optional

class WebhookSecurity:
    def __init__(self, secret_key: Optional[str] = None):
        self.secret_key = secret_key or "your-webhook-secret-key"
    
    def verify_github_signature(self, payload: bytes, signature: str) -> bool:
        """Verify GitHub webhook signature"""
        if not signature.startswith('sha256='):
            return False
        
        expected_signature = 'sha256=' + hmac.new(
            self.secret_key.encode(),
            payload,
            hashlib.sha256
        ).hexdigest()
        
        return hmac.compare_digest(signature, expected_signature)
    
    async def validate_webhook(self, request: Request) -> dict:
        """Validate incoming webhook request"""
        # Get raw body for signature verification
        body = await request.body()
        
        # Get GitHub signature header
        signature = request.headers.get('X-Hub-Signature-256', '')
        
        # Verify signature if secret is configured
        if self.secret_key and signature:
            if not self.verify_github_signature(body, signature):
                raise HTTPException(
                    status_code=401, 
                    detail="Invalid webhook signature"
                )
        
        # Parse JSON payload
        try:
            import json
            payload = json.loads(body.decode())
        except json.JSONDecodeError:
            raise HTTPException(
                status_code=400, 
                detail="Invalid JSON payload"
            )
        
        # Validate required fields
        if 'repository' not in payload:
            raise HTTPException(
                status_code=400, 
                detail="Missing repository information"
            )
        
        return payload

# Rate limiting decorator
from functools import wraps
from time import time
from collections import defaultdict

class RateLimiter:
    def __init__(self, max_requests: int = 10, window_seconds: int = 60):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self.requests = defaultdict(list)
    
    def is_allowed(self, client_ip: str) -> bool:
        now = time()
        # Clean old requests
        self.requests[client_ip] = [
            req_time for req_time in self.requests[client_ip]
            if now - req_time < self.window_seconds
        ]
        
        # Check if under limit
        if len(self.requests[client_ip]) >= self.max_requests:
            return False
        
        # Add current request
        self.requests[client_ip].append(now)
        return True

# Initialize security components
webhook_security = WebhookSecurity()
rate_limiter = RateLimiter(max_requests=5, window_seconds=60)
