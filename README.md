# CI/CD Automation Server

A comprehensive CI/CD automation server that integrates with Git repositories to automatically run build, test, and deployment pipelines.

## Features

- 🔗 **Git Integration**: Webhook support for GitHub/GitLab repositories
- 🚀 **Automated Pipelines**: Trigger builds on code push events
- 📊 **Real-time Dashboard**: Monitor build status and view logs
- 🗄️ **Job Management**: Queue, execute, and track CI/CD jobs
- 📝 **Detailed Logging**: Capture and store build outputs
- 🔐 **Security**: Authentication and authorization features

## Architecture

```
[Git Repository] → [Webhook] → [CI/CD Server] → [Job Queue] → [Runner]
                                      ↓
                              [Database (Jobs/Logs)]
                                      ↓
                              [React Dashboard]
```

## Tech Stack

### Backend
- **FastAPI**: Modern Python web framework
- **SQLite**: Database for jobs and logs
- **Asyncio**: Asynchronous job processing
- **Subprocess**: Command execution

### Frontend
- **React**: Modern UI library
- **Axios**: HTTP client
- **Tailwind CSS**: Utility-first CSS framework
- **React Router**: Client-side routing

## Quick Start

### Prerequisites
- Python 3.8+
- Node.js 16+
- Git

### Backend Setup
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Frontend Setup
```bash
cd frontend
npm install
npm start
```

### Webhook Configuration
1. Start the server
2. Expose using ngrok: `ngrok http 8000`
3. Add webhook URL to your Git repository: `https://your-ngrok-url.ngrok.io/webhook`

## API Endpoints

- `POST /webhook` - Receive Git webhook events
- `GET /jobs` - List all jobs
- `GET /jobs/{job_id}` - Get specific job details
- `GET /jobs/{job_id}/logs` - Get job logs
- `DELETE /jobs/{job_id}` - Delete a job

## Project Structure

```
cicd-automation-server/
├── backend/
│   ├── main.py              # FastAPI application
│   ├── models.py            # Database models
│   ├── database.py          # Database configuration
│   ├── job_runner.py        # Job execution logic
│   ├── requirements.txt     # Python dependencies
│   └── repos/              # Cloned repositories
├── frontend/
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── App.js         # Main application
│   ├── public/
│   └── package.json       # Node dependencies
└── README.md
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

MIT License - see LICENSE file for details
