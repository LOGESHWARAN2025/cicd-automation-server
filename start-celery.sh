#!/bin/bash

# Linux/Mac script to start CI/CD server with Celery

echo "========================================"
echo "CI/CD Automation Server - Celery Mode"
echo "========================================"

# Check if Redis is running
echo "Checking Redis connection..."
if ! redis-cli ping >/dev/null 2>&1; then
    echo "❌ Redis is not running. Please start Redis first:"
    echo "   1. Install Redis: sudo apt install redis-server (Ubuntu)"
    echo "   2. Start Redis: redis-server"
    echo "   3. Or use Docker: docker run -d -p 6379:6379 redis:alpine"
    exit 1
fi

echo "✅ Redis is running"

# Change to backend directory
cd backend

# Create virtual environment if it doesn't exist
if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
fi

echo "Activating virtual environment..."
source venv/bin/activate

echo "Installing dependencies..."
pip install -r requirements-celery.txt

# Function to cleanup on exit
cleanup() {
    echo "Stopping services..."
    kill $CELERY_PID $FLOWER_PID $UVICORN_PID 2>/dev/null
    exit 0
}

trap cleanup SIGINT SIGTERM

# Start Celery worker in background
echo "Starting Celery Worker..."
celery -A celery_worker worker --loglevel=info &
CELERY_PID=$!

# Start Flower monitor in background
echo "Starting Flower Monitor..."
celery -A celery_worker flower --port=5555 &
FLOWER_PID=$!

# Start FastAPI server in background
echo "Starting FastAPI Server..."
uvicorn main_celery:app --reload --port 8000 &
UVICORN_PID=$!

echo ""
echo "========================================"
echo "All services started!"
echo "========================================"
echo "FastAPI Server: http://localhost:8000"
echo "Flower Monitor:  http://localhost:5555"
echo ""
echo "Press Ctrl+C to stop all services..."

# Wait for all background processes
wait
