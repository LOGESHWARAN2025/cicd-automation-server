#!/bin/bash

# CI/CD Automation Server Deployment Script
# Supports Docker Compose and Kubernetes deployment

set -e

echo "🚀 CI/CD Automation Server Deployment Script"
echo "=============================================="

# Function to check if command exists
command_exists() {
    command -v "$1" >/dev/null 2>&1
}

# Function to deploy with Docker Compose
deploy_docker() {
    echo "📦 Deploying with Docker Compose..."
    
    if ! command_exists docker-compose; then
        echo "❌ docker-compose not found. Please install Docker Compose."
        exit 1
    fi
    
    # Choose deployment type
    echo "Select deployment type:"
    echo "1) Basic (SQLite + Simple)"
    echo "2) Enhanced (Redis + Celery + PostgreSQL)"
    read -p "Enter choice (1-2): " choice
    
    case $choice in
        1)
            echo "🔧 Deploying basic version..."
            docker-compose up -d --build
            ;;
        2)
            echo "🔧 Deploying enhanced version with Celery..."
            docker-compose -f docker-compose.celery.yml up -d --build
            ;;
        *)
            echo "❌ Invalid choice"
            exit 1
            ;;
    esac
    
    echo "✅ Docker deployment completed!"
    echo "🌐 Access your application at: http://localhost:8000"
    echo "📊 Flower monitoring (if enhanced): http://localhost:5555"
}

# Function to deploy with Kubernetes
deploy_kubernetes() {
    echo "☸️  Deploying with Kubernetes..."
    
    if ! command_exists kubectl; then
        echo "❌ kubectl not found. Please install kubectl."
        exit 1
    fi
    
    # Build and tag Docker image
    echo "🔨 Building Docker image..."
    docker build -t cicd-automation:latest .
    
    # Apply Kubernetes manifests
    echo "📋 Applying Kubernetes manifests..."
    kubectl apply -f k8s/namespace.yaml
    kubectl apply -f k8s/redis.yaml
    kubectl apply -f k8s/web-app.yaml
    
    # Create database secret (you'll need to update this with real values)
    kubectl create secret generic db-secret \
        --from-literal=database-url="sqlite:///./data/cicd.db" \
        -n cicd-automation \
        --dry-run=client -o yaml | kubectl apply -f -
    
    echo "✅ Kubernetes deployment completed!"
    echo "🔍 Check status with: kubectl get pods -n cicd-automation"
    echo "🌐 Get service URL with: kubectl get services -n cicd-automation"
}

# Function to setup development environment
setup_dev() {
    echo "🛠️  Setting up development environment..."
    
    # Install Python dependencies
    if [ -f "backend/requirements-celery.txt" ]; then
        echo "📦 Installing Python dependencies..."
        pip install -r backend/requirements-celery.txt
    fi
    
    # Install Node.js dependencies
    if [ -f "frontend/package.json" ]; then
        echo "📦 Installing Node.js dependencies..."
        cd frontend && npm install && cd ..
    fi
    
    # Start Redis (if available)
    if command_exists redis-server; then
        echo "🔴 Starting Redis server..."
        redis-server --daemonize yes
    else
        echo "⚠️  Redis not found. Install Redis for full functionality."
    fi
    
    echo "✅ Development environment setup completed!"
    echo "🚀 Start backend: cd backend && uvicorn main_celery:app --reload"
    echo "🚀 Start worker: cd backend && celery -A celery_worker worker --loglevel=info"
    echo "🚀 Start frontend: cd frontend && npm start"
}

# Function to show status
show_status() {
    echo "📊 System Status"
    echo "==============="
    
    # Check Docker containers
    if command_exists docker; then
        echo "🐳 Docker containers:"
        docker ps --filter "name=cicd" --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    fi
    
    # Check Kubernetes pods
    if command_exists kubectl; then
        echo "☸️  Kubernetes pods:"
        kubectl get pods -n cicd-automation 2>/dev/null || echo "No Kubernetes deployment found"
    fi
    
    # Check local processes
    echo "🔍 Local processes:"
    pgrep -f "uvicorn.*main" && echo "✅ FastAPI server running" || echo "❌ FastAPI server not running"
    pgrep -f "celery.*worker" && echo "✅ Celery worker running" || echo "❌ Celery worker not running"
    pgrep -f "redis-server" && echo "✅ Redis server running" || echo "❌ Redis server not running"
}

# Main menu
case "${1:-menu}" in
    docker)
        deploy_docker
        ;;
    k8s|kubernetes)
        deploy_kubernetes
        ;;
    dev|development)
        setup_dev
        ;;
    status)
        show_status
        ;;
    menu|*)
        echo "Usage: $0 [option]"
        echo ""
        echo "Options:"
        echo "  docker      - Deploy with Docker Compose"
        echo "  kubernetes  - Deploy with Kubernetes"
        echo "  dev         - Setup development environment"
        echo "  status      - Show system status"
        echo ""
        echo "Examples:"
        echo "  $0 docker"
        echo "  $0 kubernetes"
        echo "  $0 dev"
        ;;
esac
