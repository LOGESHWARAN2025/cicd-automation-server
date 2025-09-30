# 🚀 CI/CD Automation Server - Complete Deployment Guide

## 📋 **Deployment Options Overview**

Your CI/CD Automation Server now supports multiple deployment architectures:

### **1. Basic Version (Current)**
- ✅ **FastAPI** + **SQLite** + **In-memory jobs**
- ✅ **React Frontend** with professional UI
- ✅ **Perfect for**: Development, demos, small teams

### **2. Enhanced Version (Redis + Celery)**
- ✅ **Distributed job queues** with Redis + Celery
- ✅ **PostgreSQL** database for production
- ✅ **Scalable workers** for parallel job processing
- ✅ **Perfect for**: Production, large teams, high load

### **3. Container Deployment**
- ✅ **Docker Compose** for easy local deployment
- ✅ **Kubernetes** for cloud-native scaling
- ✅ **Perfect for**: Cloud deployment, DevOps showcase

---

## 🚀 Overview

This guide covers deploying the enhanced CI/CD Automation Server with Redis queues, PostgreSQL, JWT authentication, and Kubernetes support.

## 📋 Prerequisites

- Docker & Docker Compose
- Kubernetes cluster (minikube, kind, or cloud provider)
- kubectl configured
- Node.js 16+ (for local development)
- Python 3.9+ (for local development)

## 🏗️ Architecture

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend │    │  FastAPI Backend │    │ PostgreSQL DB   │
│   (Port 3000)   │◄──►│   (Port 8000)   │◄──►│   (Port 5432)   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                                │
                                ▼
                       ┌─────────────────┐    ┌─────────────────┐
                       │  Redis Broker   │    │ Celery Workers  │
                       │   (Port 6379)   │◄──►│  (Background)   │
                       └─────────────────┘    └─────────────────┘
```

## 🐳 Docker Deployment

### 1. Environment Setup

Copy and configure environment variables:

```bash
cp backend/.env.example backend/.env
```

Update the following in `backend/.env`:

```env
# Database Configuration
DATABASE_URL=postgresql://postgres:password@postgres:5432/cicd_automation

# Redis Configuration
REDIS_URL=redis://redis:6379/0

# Security (IMPORTANT: Change in production)
SECRET_KEY=your-super-secret-key-change-in-production
WEBHOOK_SECRET=your-webhook-secret-key

# Email Notifications
SMTP_SERVER=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-app-password
FROM_EMAIL=your-email@gmail.com
NOTIFICATION_EMAIL=recipient@example.com
```

### 2. Build and Deploy

```bash
# Build and start all services
docker-compose -f docker-compose.enhanced.yml up -d

# Check service status
docker-compose -f docker-compose.enhanced.yml ps

# View logs
docker-compose -f docker-compose.enhanced.yml logs -f backend
docker-compose -f docker-compose.enhanced.yml logs -f celery-worker
```

### 3. Access Services

- **Frontend**: http://localhost:3000
- **API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Celery Flower**: http://localhost:5555
- **PostgreSQL**: localhost:5432

## ☸️ Kubernetes Deployment

### 1. Prerequisites

Ensure you have:
- Kubernetes cluster running
- kubectl configured
- Ingress controller installed (nginx recommended)

### 2. Deploy to Kubernetes

```bash
cd kubernetes/

# Make deployment script executable (Linux/Mac)
chmod +x deploy.yaml

# Deploy all components
kubectl apply -f namespace.yaml
kubectl apply -f postgres.yaml
kubectl apply -f redis.yaml
kubectl apply -f backend.yaml
kubectl apply -f celery.yaml
kubectl apply -f frontend.yaml

# Check deployment status
kubectl get pods -n cicd-automation
kubectl get services -n cicd-automation
kubectl get ingress -n cicd-automation
```

### 3. Configure DNS (Local Development)

Add to your `/etc/hosts` file:

```
127.0.0.1 cicd.local
127.0.0.1 api.cicd.local
127.0.0.1 flower.cicd.local
```

### 4. Access Services

- **Frontend**: http://cicd.local
- **API**: http://api.cicd.local
- **Celery Flower**: http://flower.cicd.local

## 🔐 Authentication

### Default Users

The system comes with pre-configured users:

| Username | Password | Role  |
|----------|----------|-------|
| admin    | admin123 | Admin |
| user     | user123  | User  |

### API Authentication

Two methods are supported:

1. **JWT Tokens** (Web Dashboard)
   ```bash
   # Login to get token
   curl -X POST http://localhost:8000/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username": "admin", "password": "admin123"}'
   
   # Use token in requests
   curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/jobs
   ```

2. **API Keys** (Programmatic Access)
   ```bash
   # Create API key (requires JWT token)
   curl -X POST http://localhost:8000/auth/api-keys \
     -H "Authorization: Bearer YOUR_JWT_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"name": "My API Key"}'
   
   # Use API key in requests
   curl -H "Authorization: Bearer cicd_YOUR_API_KEY" \
     http://localhost:8000/jobs
   ```

## 🔧 Configuration

### Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | Required |
| `REDIS_URL` | Redis connection string | Required |
| `SECRET_KEY` | JWT signing key | Required |
| `WEBHOOK_SECRET` | Webhook validation secret | Optional |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | JWT expiration time | 30 |
| `MAX_CONCURRENT_JOBS` | Max parallel jobs | 5 |
| `SMTP_*` | Email configuration | Optional |

### Webhook Setup

1. **Generate webhook secret**:
   ```bash
   openssl rand -hex 32
   ```

2. **Configure in GitHub**:
   - Go to Repository Settings → Webhooks
   - Add webhook URL: `https://your-domain.com/webhook`
   - Set content type: `application/json`
   - Add secret from step 1
   - Select events: `Push`, `Pull Request`

## 📊 Monitoring

### Celery Flower Dashboard

Access Celery Flower at http://localhost:5555 to monitor:
- Active workers
- Task queues
- Task history
- Worker statistics

### Health Checks

```bash
# Backend health
curl http://localhost:8000/

# Database connection
kubectl exec -it deployment/postgres -n cicd-automation -- psql -U postgres -d cicd_automation -c "SELECT 1;"

# Redis connection
kubectl exec -it deployment/redis -n cicd-automation -- redis-cli ping
```

### Logs

```bash
# Backend logs
kubectl logs -f deployment/backend -n cicd-automation

# Celery worker logs
kubectl logs -f deployment/celery-worker -n cicd-automation

# Database logs
kubectl logs -f deployment/postgres -n cicd-automation
```

## 🔄 Scaling

### Horizontal Scaling

```bash
# Scale backend replicas
kubectl scale deployment backend --replicas=3 -n cicd-automation

# Scale Celery workers
kubectl scale deployment celery-worker --replicas=5 -n cicd-automation

# Scale frontend replicas
kubectl scale deployment frontend --replicas=2 -n cicd-automation
```

### Resource Limits

Update resource limits in Kubernetes manifests:

```yaml
resources:
  requests:
    memory: "512Mi"
    cpu: "250m"
  limits:
    memory: "1Gi"
    cpu: "500m"
```

## 🛠️ Maintenance

### Database Migrations

```bash
# Connect to PostgreSQL
kubectl exec -it deployment/postgres -n cicd-automation -- psql -U postgres -d cicd_automation

# Run custom SQL migrations
\i /path/to/migration.sql
```

### Backup & Recovery

```bash
# Backup database
kubectl exec deployment/postgres -n cicd-automation -- pg_dump -U postgres cicd_automation > backup.sql

# Restore database
kubectl exec -i deployment/postgres -n cicd-automation -- psql -U postgres cicd_automation < backup.sql
```

### Cleanup Old Jobs

The system automatically cleans up jobs older than 30 days. Manual cleanup:

```bash
# Trigger cleanup task
curl -X POST http://localhost:8000/admin/cleanup \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

## 🚨 Troubleshooting

### Common Issues

1. **Database Connection Failed**
   ```bash
   # Check PostgreSQL status
   kubectl get pods -l app=postgres -n cicd-automation
   kubectl logs deployment/postgres -n cicd-automation
   ```

2. **Celery Workers Not Processing Jobs**
   ```bash
   # Check worker status
   kubectl logs deployment/celery-worker -n cicd-automation
   
   # Check Redis connection
   kubectl exec deployment/redis -n cicd-automation -- redis-cli ping
   ```

3. **Authentication Issues**
   ```bash
   # Verify JWT secret is set
   kubectl get configmap backend-config -n cicd-automation -o yaml
   
   # Check user exists
   kubectl exec deployment/postgres -n cicd-automation -- psql -U postgres -d cicd_automation -c "SELECT * FROM users;"
   ```

### Performance Tuning

1. **Database Performance**
   - Increase PostgreSQL `shared_buffers`
   - Add database indexes for custom queries
   - Enable connection pooling

2. **Redis Performance**
   - Increase Redis memory limit
   - Configure Redis persistence
   - Use Redis Cluster for high availability

3. **Celery Performance**
   - Adjust worker concurrency
   - Use different queues for different job types
   - Monitor task execution times

## 🔒 Security Best Practices

1. **Change Default Credentials**
   - Update admin password
   - Generate strong JWT secret
   - Use secure webhook secrets

2. **Network Security**
   - Use TLS/SSL certificates
   - Configure firewall rules
   - Implement network policies

3. **Access Control**
   - Use RBAC in Kubernetes
   - Limit API key permissions
   - Regular security audits

## 📈 Production Considerations

1. **High Availability**
   - Deploy across multiple nodes
   - Use managed databases (RDS, Cloud SQL)
   - Implement load balancing

2. **Monitoring & Alerting**
   - Set up Prometheus metrics
   - Configure Grafana dashboards
   - Implement health checks

3. **Backup Strategy**
   - Automated database backups
   - Configuration backups
   - Disaster recovery plan

## 🆘 Support

For issues and questions:
1. Check logs using commands above
2. Review configuration settings
3. Consult API documentation at `/docs`
4. Check GitHub issues and discussions

---

**🎉 Congratulations!** Your CI/CD Automation Server is now deployed with enterprise-grade features including scalable job queues, authentication, and production-ready deployment options.
