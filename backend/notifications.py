import smtplib
import os
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from typing import Optional
import logging
from datetime import datetime

logger = logging.getLogger(__name__)

class NotificationService:
    def __init__(self):
        self.smtp_server = os.getenv("SMTP_SERVER", "smtp.gmail.com")
        self.smtp_port = int(os.getenv("SMTP_PORT", "587"))
        self.smtp_username = os.getenv("SMTP_USERNAME", "")
        self.smtp_password = os.getenv("SMTP_PASSWORD", "")
        self.from_email = os.getenv("FROM_EMAIL", self.smtp_username)
        
    def send_email(self, to_email: str, subject: str, body: str, html_body: Optional[str] = None) -> bool:
        """Send email notification"""
        try:
            if not self.smtp_username or not self.smtp_password:
                logger.warning("Email credentials not configured, skipping email notification")
                return False
                
            msg = MIMEMultipart('alternative')
            msg['Subject'] = subject
            msg['From'] = self.from_email
            msg['To'] = to_email
            
            # Add text part
            text_part = MIMEText(body, 'plain')
            msg.attach(text_part)
            
            # Add HTML part if provided
            if html_body:
                html_part = MIMEText(html_body, 'html')
                msg.attach(html_part)
            
            # Send email
            with smtplib.SMTP(self.smtp_server, self.smtp_port) as server:
                server.starttls()
                server.login(self.smtp_username, self.smtp_password)
                server.send_message(msg)
                
            logger.info(f"Email sent successfully to {to_email}")
            return True
            
        except Exception as e:
            logger.error(f"Failed to send email: {str(e)}")
            return False
    
    def send_job_completion_notification(self, job, recipient_email: str):
        """Send job completion notification"""
        status_emoji = "✅" if job.status.value == "success" else "❌"
        
        subject = f"{status_emoji} CI/CD Job {job.status.value.title()} - {job.repository_url.split('/')[-1].replace('.git', '')}"
        
        # Text body
        body = f"""
CI/CD Job Notification

Repository: {job.repository_url}
Branch: {job.branch}
Status: {job.status.value.upper()}
Author: {job.author or 'Unknown'}
Commit: {job.commit_hash[:8] if job.commit_hash else 'N/A'}
Message: {job.commit_message or 'No message'}

Started: {job.started_at.strftime('%Y-%m-%d %H:%M:%S') if job.started_at else 'N/A'}
Completed: {job.completed_at.strftime('%Y-%m-%d %H:%M:%S') if job.completed_at else 'N/A'}

{f'Error: {job.error_message}' if job.error_message else ''}

View full logs: http://localhost:3001
        """
        
        # HTML body
        html_body = f"""
        <html>
        <body style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: {'#d4edda' if job.status.value == 'success' else '#f8d7da'}; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h2 style="margin: 0; color: {'#155724' if job.status.value == 'success' else '#721c24'};">
                    {status_emoji} CI/CD Job {job.status.value.title()}
                </h2>
            </div>
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h3 style="margin-top: 0;">Job Details</h3>
                <table style="width: 100%; border-collapse: collapse;">
                    <tr><td style="padding: 8px; font-weight: bold;">Repository:</td><td style="padding: 8px;">{job.repository_url}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold;">Branch:</td><td style="padding: 8px;">{job.branch}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold;">Status:</td><td style="padding: 8px;"><span style="background: {'#28a745' if job.status.value == 'success' else '#dc3545'}; color: white; padding: 4px 8px; border-radius: 4px;">{job.status.value.upper()}</span></td></tr>
                    <tr><td style="padding: 8px; font-weight: bold;">Author:</td><td style="padding: 8px;">{job.author or 'Unknown'}</td></tr>
                    <tr><td style="padding: 8px; font-weight: bold;">Commit:</td><td style="padding: 8px;"><code>{job.commit_hash[:8] if job.commit_hash else 'N/A'}</code></td></tr>
                </table>
            </div>
            
            {f'<div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin-bottom: 20px;"><strong>Commit Message:</strong><br>{job.commit_message}</div>' if job.commit_message else ''}
            
            <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
                <h3 style="margin-top: 0;">Timing</h3>
                <p><strong>Started:</strong> {job.started_at.strftime('%Y-%m-%d %H:%M:%S') if job.started_at else 'N/A'}</p>
                <p><strong>Completed:</strong> {job.completed_at.strftime('%Y-%m-%d %H:%M:%S') if job.completed_at else 'N/A'}</p>
            </div>
            
            {f'<div style="background: #f8d7da; padding: 15px; border-radius: 8px; margin-bottom: 20px; color: #721c24;"><strong>Error:</strong><br><code>{job.error_message}</code></div>' if job.error_message else ''}
            
            <div style="text-align: center; margin-top: 30px;">
                <a href="http://localhost:3001" style="background: #007bff; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">View Dashboard</a>
            </div>
            
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #dee2e6; color: #6c757d; font-size: 12px;">
                <p>This notification was sent by your CI/CD Automation Server.</p>
                <p>Generated at: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
            </div>
        </body>
        </html>
        """
        
        return self.send_email(recipient_email, subject, body, html_body)

# Global notification service instance
notification_service = NotificationService()
