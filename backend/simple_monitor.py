#!/usr/bin/env python3
"""
Simple monitoring dashboard for CI/CD jobs
This creates a web interface similar to Flower but for our CI/CD system
"""

from fastapi import FastAPI, Request
from fastapi.responses import HTMLResponse
from fastapi.staticfiles import StaticFiles
import uvicorn
import json
import sqlite3
from datetime import datetime
from pathlib import Path

app = FastAPI(title="CI/CD Monitor", description="Simple monitoring dashboard for CI/CD jobs")

# HTML template for the monitoring dashboard
MONITOR_HTML = """
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>CI/CD Monitor Dashboard</title>
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            margin: 0;
            padding: 20px;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
        }
        .container {
            max-width: 1200px;
            margin: 0 auto;
            background: white;
            border-radius: 10px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.3);
            overflow: hidden;
        }
        .header {
            background: linear-gradient(135deg, #4CAF50 0%, #45a049 100%);
            color: white;
            padding: 20px;
            text-align: center;
        }
        .stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
            gap: 20px;
            padding: 20px;
            background: #f8f9fa;
        }
        .stat-card {
            background: white;
            padding: 20px;
            border-radius: 8px;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            text-align: center;
        }
        .stat-number {
            font-size: 2em;
            font-weight: bold;
            margin-bottom: 5px;
        }
        .stat-label {
            color: #666;
            font-size: 0.9em;
        }
        .jobs-section {
            padding: 20px;
        }
        .job-card {
            background: white;
            border: 1px solid #ddd;
            border-radius: 8px;
            padding: 15px;
            margin-bottom: 10px;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
        }
        .job-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 10px;
        }
        .job-id {
            font-family: monospace;
            background: #f0f0f0;
            padding: 2px 6px;
            border-radius: 3px;
            font-size: 0.9em;
        }
        .status {
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 0.8em;
            font-weight: bold;
            text-transform: uppercase;
        }
        .status.success { background: #d4edda; color: #155724; }
        .status.failed { background: #f8d7da; color: #721c24; }
        .status.running { background: #d1ecf1; color: #0c5460; }
        .status.queued { background: #fff3cd; color: #856404; }
        .refresh-btn {
            position: fixed;
            bottom: 20px;
            right: 20px;
            background: #007bff;
            color: white;
            border: none;
            padding: 15px 20px;
            border-radius: 50px;
            cursor: pointer;
            box-shadow: 0 4px 15px rgba(0,123,255,0.3);
            font-weight: bold;
        }
        .refresh-btn:hover {
            background: #0056b3;
            transform: translateY(-2px);
        }
        .no-jobs {
            text-align: center;
            color: #666;
            font-style: italic;
            padding: 40px;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🚀 CI/CD Monitor Dashboard</h1>
            <p>Real-time monitoring for your CI/CD automation server</p>
        </div>
        
        <div class="stats">
            <div class="stat-card">
                <div class="stat-number" style="color: #28a745;">{{total_jobs}}</div>
                <div class="stat-label">Total Jobs</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" style="color: #ffc107;">{{queued_jobs}}</div>
                <div class="stat-label">Queued</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" style="color: #17a2b8;">{{running_jobs}}</div>
                <div class="stat-label">Running</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" style="color: #28a745;">{{success_jobs}}</div>
                <div class="stat-label">Success</div>
            </div>
            <div class="stat-card">
                <div class="stat-number" style="color: #dc3545;">{{failed_jobs}}</div>
                <div class="stat-label">Failed</div>
            </div>
        </div>
        
        <div class="jobs-section">
            <h2>Recent Jobs</h2>
            {{jobs_html}}
        </div>
    </div>
    
    <button class="refresh-btn" onclick="location.reload()">🔄 Refresh</button>
    
    <script>
        // Auto-refresh every 30 seconds
        setTimeout(() => location.reload(), 30000);
    </script>
</body>
</html>
"""

def get_jobs_from_db():
    """Get jobs from the SQLite database"""
    db_path = Path("data/cicd.db")
    if not db_path.exists():
        return []
    
    try:
        conn = sqlite3.connect(str(db_path))
        conn.row_factory = sqlite3.Row
        cursor = conn.cursor()
        
        cursor.execute("""
            SELECT * FROM jobs 
            ORDER BY created_at DESC 
            LIMIT 20
        """)
        
        jobs = [dict(row) for row in cursor.fetchall()]
        conn.close()
        return jobs
    except Exception as e:
        print(f"Database error: {e}")
        return []

def get_job_stats():
    """Get job statistics"""
    jobs = get_jobs_from_db()
    
    stats = {
        'total_jobs': len(jobs),
        'queued_jobs': len([j for j in jobs if j['status'] == 'QUEUED']),
        'running_jobs': len([j for j in jobs if j['status'] == 'RUNNING']),
        'success_jobs': len([j for j in jobs if j['status'] == 'SUCCESS']),
        'failed_jobs': len([j for j in jobs if j['status'] == 'FAILED']),
    }
    
    return stats

def format_jobs_html(jobs):
    """Format jobs as HTML"""
    if not jobs:
        return '<div class="no-jobs">No jobs found. Create some jobs to see them here!</div>'
    
    html = ""
    for job in jobs:
        status_class = job['status'].lower()
        created_at = job['created_at']
        
        html += f"""
        <div class="job-card">
            <div class="job-header">
                <div>
                    <span class="job-id">{job['id'][:8]}...</span>
                    <strong>{job.get('repository_url', 'N/A')}</strong>
                </div>
                <span class="status {status_class}">{job['status']}</span>
            </div>
            <div>
                <strong>Branch:</strong> {job.get('branch', 'N/A')} | 
                <strong>Author:</strong> {job.get('author', 'N/A')} | 
                <strong>Created:</strong> {created_at}
            </div>
            {f'<div style="margin-top: 10px;"><strong>Commit:</strong> {job.get("commit_message", "N/A")}</div>' if job.get('commit_message') else ''}
        </div>
        """
    
    return html

@app.get("/", response_class=HTMLResponse)
async def monitor_dashboard():
    """Main monitoring dashboard"""
    jobs = get_jobs_from_db()
    stats = get_job_stats()
    jobs_html = format_jobs_html(jobs)
    
    html = MONITOR_HTML.replace('{{total_jobs}}', str(stats['total_jobs']))
    html = html.replace('{{queued_jobs}}', str(stats['queued_jobs']))
    html = html.replace('{{running_jobs}}', str(stats['running_jobs']))
    html = html.replace('{{success_jobs}}', str(stats['success_jobs']))
    html = html.replace('{{failed_jobs}}', str(stats['failed_jobs']))
    html = html.replace('{{jobs_html}}', jobs_html)
    
    return html

@app.get("/api/stats")
async def get_stats():
    """API endpoint for statistics"""
    return get_job_stats()

@app.get("/api/jobs")
async def get_jobs():
    """API endpoint for jobs"""
    return get_jobs_from_db()

if __name__ == "__main__":
    print("🚀 Starting CI/CD Monitor Dashboard on http://localhost:5555")
    print("This dashboard shows your CI/CD jobs and statistics")
    print("Press Ctrl+C to stop")
    
    uvicorn.run(app, host="0.0.0.0", port=5555, log_level="info")
