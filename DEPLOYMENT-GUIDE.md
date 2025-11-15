# 🚀 HM-ERP Deployment Guide

This guide provides step-by-step instructions for deploying HM-ERP to various platforms.

## 📋 Pre-Deployment Checklist

### ✅ Required Files Verification
- [ ] `package.json` (both frontend and backend)
- [ ] `.env.example` files
- [ ] `Dockerfile` and `docker-compose.yml`
- [ ] `railway.toml` and `nixpacks.toml`
- [ ] `prisma/schema.prisma`
- [ ] Build scripts in package.json

### ✅ Environment Setup
- [ ] Node.js 18+ installed
- [ ] PostgreSQL 14+ access
- [ ] Redis 6+ access
- [ ] Git repository configured
- [ ] Environment variables documented

### ✅ Database Preparation
- [ ] Database created
- [ ] Schema migrations ready
- [ ] Seed data prepared
- [ ] Backup strategy in place

## 🏗️ Platform-Specific Deployments

### 1. Railway.app Deployment (Recommended)

#### Step 1: Repository Setup
```bash
# Push to GitHub
git add .
git commit -m "feat: complete multi-store POS system deployment"
git push origin main

# Connect to Railway
# 1. Login to Railway.app
# 2. Click "New Project"
# 3. "Deploy from GitHub repo"
# 4. Select your repository
```

#### Step 2: Environment Configuration
In Railway dashboard, set these environment variables:

```env
# Production Settings
NODE_ENV=production
PORT=3000

# Database (Railway PostgreSQL Service)
DATABASE_URL=${{postgresql.DATABASE_URL}}

# Redis (Railway Redis Service)
REDIS_URL=${{redis.REDIS_URL}}

# JWT Secrets (Generate secure random strings)
JWT_SECRET=your-super-secure-jwt-secret-here
JWT_REFRESH_SECRET=your-super-secure-refresh-secret-here

# Application Settings
UPLOAD_DIR=/tmp/uploads
MAX_FILE_SIZE=5242880

# CORS Settings
FRONTEND_URL=https://your-app-name.railway.app
```

#### Step 3: Service Configuration
```toml
# railway.toml (already included)
[build]
builder = "NIXPACKS"

[deploy]
startCommand = "npm run docker:up"
healthcheckPath = "/health"
restartPolicyType = "on_failure"
restartPolicyMaxRetries = 10
```

#### Step 4: Database Setup
```bash
# Railway will automatically run migrations on deploy
# Manual database access via Railway CLI:
railway login
railway link
railway run "npx prisma studio"
```

### 2. Docker Production Deployment

#### Step 1: Production Dockerfile
```dockerfile
# Dockerfile.prod (already configured)
FROM node:18-alpine AS base

# Install dependencies
FROM base AS deps
WORKDIR /app

# Backend dependencies
COPY backend/package*.json ./
RUN npm ci --only=production

# Frontend dependencies
COPY frontend/package*.json ./frontend/
RUN cd frontend && npm ci

# Build frontend
FROM deps AS build
WORKDIR /app
COPY frontend ./frontend
RUN cd frontend && npm run build

# Production image
FROM base AS runner
WORKDIR /app

# Create production user
RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nodejs

# Copy backend
COPY backend ./backend
COPY backend/prisma ./backend/prisma
COPY --from=deps /app/node_modules ./backend/node_modules
COPY --from=build /app/frontend/dist ./frontend/dist

# Generate Prisma client
RUN cd backend && npx prisma generate

USER nodejs

EXPOSE 3000
CMD ["cd", "backend", "&&", "npm", "start"]
```

#### Step 2: Production Docker Compose
```yaml
# docker-compose.prod.yml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile.prod
    ports:
      - "3000:3000"
    environment:
      - NODE_ENV=production
      - DATABASE_URL=postgresql://postgres:password@db:5432/hm_erp
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
    restart: unless-stopped

  db:
    image: postgres:14-alpine
    environment:
      - POSTGRES_DB=hm_erp
      - POSTGRES_USER=postgres
      - POSTGRES_PASSWORD=password
    volumes:
      - postgres_data:/var/lib/postgresql/data
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes
    volumes:
      - redis_data:/data
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
```

#### Step 3: Deploy Commands
```bash
# Build and start
docker-compose -f docker-compose.prod.yml up -d

# Run migrations
docker-compose -f docker-compose.prod.yml exec app npx prisma migrate deploy

# Seed database (optional)
docker-compose -f docker-compose.prod.yml exec app npm run db:seed

# View logs
docker-compose -f docker-compose.prod.yml logs -f
```

### 3. VPS/Cloud Server Deployment

#### Step 1: Server Setup
```bash
# Update system
sudo apt update && sudo apt upgrade -y

# Install Node.js 18
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs

# Install PostgreSQL
sudo apt install postgresql postgresql-contrib

# Install Redis
sudo apt install redis-server

# Install Nginx
sudo apt install nginx

# Install PM2
sudo npm install -g pm2
```

#### Step 2: Database Configuration
```bash
# Create database
sudo -u postgres psql
CREATE DATABASE hm_erp;
CREATE USER erp_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE hm_erp TO erp_user;
\q

# Configure PostgreSQL
sudo nano /etc/postgresql/14/main/postgresql.conf
# Set: listen_addresses = 'localhost'

sudo nano /etc/postgresql/14/main/pg_hba.conf
# Add: local   hm_erp   erp_user   md5

sudo systemctl restart postgresql
```

#### Step 3: Application Setup
```bash
# Clone repository
git clone <your-repo-url>
cd hm-erp

# Backend setup
cd backend
cp .env.example .env
# Edit .env with production values
npm install --production
npx prisma generate
npx prisma migrate deploy

# Frontend build
cd ../frontend
cp .env.example .env
# Edit .env with production API URL
npm install
npm run build

# Back to root
cd ..
```

#### Step 4: PM2 Configuration
```javascript
// ecosystem.config.js
module.exports = {
  apps: [{
    name: 'hm-erp',
    script: './backend/src/index.ts',
    cwd: './backend',
    instances: 'max',
    exec_mode: 'cluster',
    env: {
      NODE_ENV: 'production',
      PORT: 5000
    },
    error_file: './logs/err.log',
    out_file: './logs/out.log',
    log_file: './logs/combined.log',
    time: true,
    max_memory_restart: '1G',
    node_args: '--max-old-space-size=1024'
  }]
};
```

#### Step 5: Nginx Configuration
```nginx
# /etc/nginx/sites-available/hm-erp
server {
    listen 80;
    server_name your-domain.com;

    # Frontend
    location / {
        root /path/to/hm-erp/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # Backend API
    location /api {
        proxy_pass http://localhost:5000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }

    # Health check
    location /health {
        proxy_pass http://localhost:5000;
    }
}
```

#### Step 6: SSL with Let's Encrypt
```bash
# Install Certbot
sudo apt install certbot python3-certbot-nginx

# Get SSL certificate
sudo certbot --nginx -d your-domain.com

# Auto-renewal
sudo crontab -e
# Add: 0 12 * * * /usr/bin/certbot renew --quiet
```

#### Step 7: Start Application
```bash
# Create logs directory
mkdir logs

# Start with PM2
pm2 start ecosystem.config.js

# Save PM2 configuration
pm2 save
pm2 startup

# Enable and start Nginx
sudo systemctl enable nginx
sudo systemctl start nginx

# Check status
pm2 status
pm2 logs
```

## 🔧 Post-Deployment Verification

### Health Checks
```bash
# Backend health
curl https://your-domain.com/health

# Database connectivity
curl https://your-domain.com/health/detailed

# Frontend loading
curl -I https://your-domain.com
```

### Manual Testing Checklist
- [ ] Registration flow works
- [ ] Login/logout functions
- [ ] Dashboard loads correctly
- [ ] Product search works
- [ ] POS interface functions
- [ ] Mobile responsive design
- [ ] File uploads work
- [ ] Reports generate correctly

## 🔍 Monitoring & Maintenance

### Log Monitoring
```bash
# PM2 logs
pm2 logs

# Nginx logs
sudo tail -f /var/log/nginx/access.log
sudo tail -f /var/log/nginx/error.log

# System logs
sudo journalctl -u nginx
```

### Database Maintenance
```bash
# Daily backups
0 2 * * * pg_dump -U erp_user hm_erp > /backups/hm_erp_$(date +\%Y\%m\%d).sql

# Weekly maintenance
0 3 * * 0 npx prisma db push
```

### Performance Monitoring
```bash
# PM2 monitoring
pm2 monit

# System resources
htop
df -h
free -h
```

## 🚨 Troubleshooting

### Common Deployment Issues

**1. Database Connection Failed**
```bash
# Check PostgreSQL status
sudo systemctl status postgresql

# Test connection
psql -h localhost -U erp_user -d hm_erp

# Check logs
sudo tail -f /var/log/postgresql/postgresql-14-main.log
```

**2. Application Won't Start**
```bash
# Check PM2 logs
pm2 logs hm-erp --err

# Check environment variables
pm2 env 0

# Restart application
pm2 restart hm-erp
```

**3. Nginx 502 Bad Gateway**
```bash
# Check if backend is running
curl http://localhost:5000/health

# Check Nginx configuration
sudo nginx -t

# Restart Nginx
sudo systemctl restart nginx
```

**4. SSL Certificate Issues**
```bash
# Check certificate status
sudo certbot certificates

# Renew manually
sudo certbot renew

# Check Nginx SSL configuration
sudo nginx -t
```

## 📊 Performance Optimization

### Database Optimization
```sql
-- Add indexes for performance
CREATE INDEX CONCURRENTLY idx_products_active ON products(isActive);
CREATE INDEX CONCURRENTLY idx_orders_date ON orders(createdAt);
CREATE INDEX CONCURRENTLY idx_sales_location ON sales(storeLocationId);
```

### Caching Strategy
```bash
# Redis configuration for production
redis-cli CONFIG SET maxmemory 256mb
redis-cli CONFIG SET maxmemory-policy allkeys-lru
```

### Application Scaling
```javascript
// Scale PM2 processes
pm2 scale hm-erp +2

// Enable cluster mode
pm2 delete hm-erp
pm2 start ecosystem.config.js
```

## 🔄 Continuous Deployment

### GitHub Actions (Optional)
```yaml
# .github/workflows/deploy.yml
name: Deploy to Production

on:
  push:
    branches: [ main ]

jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
    - uses: actions/checkout@v3

    - name: Deploy to Railway
      uses: railway-app/railway-action@v1
      with:
        api-token: ${{ secrets.RAILWAY_TOKEN }}
        service: ${{ secrets.RAILWAY_SERVICE }}
```

### Automated Backups
```bash
# Backup script
#!/bin/bash
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/backups"
DB_NAME="hm_erp"

# Database backup
pg_dump -U erp_user $DB_NAME > $BACKUP_DIR/db_backup_$DATE.sql

# File backup
tar -czf $BACKUP_DIR/files_backup_$DATE.tar.gz /path/to/hm-erp/uploads

# Cleanup old backups (keep 30 days)
find $BACKUP_DIR -name "*.sql" -mtime +30 -delete
find $BACKUP_DIR -name "*.tar.gz" -mtime +30 -delete
```

---

## 📞 Support

For deployment issues:
1. Check this guide first
2. Review application logs
3. Verify environment configuration
4. Contact development team

**Deployment success! Your HM-ERP system is now live. 🎉**