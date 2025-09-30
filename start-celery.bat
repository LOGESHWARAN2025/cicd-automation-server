@echo off
REM Windows batch script to start CI/CD server with Celery

echo ========================================
echo CI/CD Automation Server - Celery Mode
echo ========================================

REM Check if Redis is running
echo Checking Redis connection...
redis-cli ping >nul 2>&1
if %errorlevel% neq 0 (
    echo Redis is not running. Please start Redis first:
    echo   1. Install Redis: https://redis.io/download
    echo   2. Start Redis: redis-server
    echo   3. Or use Docker: docker run -d -p 6379:6379 redis:alpine
    pause
    exit /b 1
)

echo Redis is running ✓

REM Change to backend directory
cd backend

REM Install dependencies if needed
if not exist "venv" (
    echo Creating virtual environment...
    python -m venv venv
)

echo Activating virtual environment...
call venv\Scripts\activate

echo Installing dependencies...
pip install -r requirements-celery.txt

REM Start services in separate windows
echo Starting Celery Worker...
start "Celery Worker" cmd /k "celery -A celery_worker worker --loglevel=info --pool=solo"

timeout /t 3 /nobreak >nul

echo Starting Flower Monitor...
start "Flower Monitor" cmd /k "celery -A celery_worker flower --port=5555"

timeout /t 3 /nobreak >nul

echo Starting FastAPI Server...
start "FastAPI Server" cmd /k "uvicorn main_celery:app --reload --port 8000"

echo.
echo ========================================
echo All services started!
echo ========================================
echo FastAPI Server: http://localhost:8000
echo Flower Monitor:  http://localhost:5555
echo.
echo Press any key to stop all services...
pause >nul

REM Kill all related processes
taskkill /f /im "celery.exe" >nul 2>&1
taskkill /f /im "uvicorn.exe" >nul 2>&1
echo Services stopped.
