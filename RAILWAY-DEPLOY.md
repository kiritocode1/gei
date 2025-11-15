`# 🚀 Railway Deployment Guide

## Quick Deploy Steps

### 1. **Push Code to GitHub**

```bash
git add .
git commit -m "Configure Railway deployment"
git push origin main
```

### 2. **Create Railway Project**

1. Go to [railway.app](https://railway.app)
2. Click **"New Project"** → **"Deploy from GitHub repo"**
3. Select your repository
4. Railway auto-detects `railway.toml` and `Dockerfile.railway`

### 3. **Add Services**

Add these services in Railway dashboard:

**PostgreSQL:**

-   Click **"New"** → **"Database"** → **"PostgreSQL"**
-   Railway auto-generates `DATABASE_URL`

**Redis (Optional but recommended):**

-   Click **"New"** → **"Database"** → **"Redis"**
-   Railway auto-generates `REDIS_URL`

### 4. **Set Environment Variables**

In your main service, add these variables:

```env
NODE_ENV=production
PORT=3000
DATABASE_URL=${{postgresql.DATABASE_URL}}
REDIS_URL=${{redis.REDIS_URL}}
JWT_SECRET=your-super-secret-jwt-key-change-this
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-this
FRONTEND_URL=${{RAILWAY_PUBLIC_DOMAIN}}
```

**Important:** Replace `JWT_SECRET` and `JWT_REFRESH_SECRET` with strong random strings.

### 5. **Deploy**

Railway automatically:

-   Builds Docker image using `Dockerfile.railway`
-   Runs database migrations
-   Starts the application
-   Exposes on port 3000

### 6. **Generate Public Domain**

1. Go to your service settings
2. Click **"Generate Domain"**
3. Your app will be available at `https://your-app-name.railway.app`

## How It Works

### Architecture

-   **Single Container**: Backend + Frontend served together
-   **Backend**: Express.js API on port 3000
-   **Frontend**: React SPA served as static files from backend
-   **Database**: PostgreSQL (Railway managed)
-   **Cache**: Redis (Railway managed, optional)

### Build Process

1. **Base Stage**: Installs dependencies, builds backend & frontend
2. **Production Stage**: Copies only built artifacts
3. **Startup**: Runs migrations → Starts server

### Request Flow

```
User → Railway Domain → Express Server
                      ├─ /api/* → API Routes
                      └─ /* → Frontend React App
```

## Troubleshooting

### Build Fails

-   Check Railway build logs
-   Verify `Dockerfile.railway` exists
-   Ensure `railway.toml` points to correct Dockerfile

### App Won't Start

-   Check environment variables are set
-   Verify database connection string
-   Check application logs in Railway dashboard

### Frontend Not Loading

-   Verify `frontend/build` folder exists after build
-   Check backend serves static files (should be automatic)
-   Verify `NODE_ENV=production` is set

### Database Migration Errors

-   Check PostgreSQL service is running
-   Verify `DATABASE_URL` is correct
-   Check Prisma schema is valid

## Verification

After deployment, test these endpoints:

```bash
# Health check
curl https://your-app-name.railway.app/health

# API endpoint
curl https://your-app-name.railway.app/api/auth/me

# Frontend (should return HTML)
curl https://your-app-name.railway.app
```

## Environment Variables Reference

| Variable             | Required | Description                            |
| -------------------- | -------- | -------------------------------------- |
| `NODE_ENV`           | Yes      | Set to `production`                    |
| `PORT`               | Yes      | Railway sets this automatically (3000) |
| `DATABASE_URL`       | Yes      | PostgreSQL connection string           |
| `REDIS_URL`          | No       | Redis connection string (optional)     |
| `JWT_SECRET`         | Yes      | Secret for JWT signing                 |
| `JWT_REFRESH_SECRET` | Yes      | Secret for refresh tokens              |
| `FRONTEND_URL`       | Yes      | Public domain URL                      |

## Cost Estimate

-   **Free Tier**: $5/month credit
-   **PostgreSQL**: ~$5/month (512MB)
-   **Redis**: ~$3/month (25MB)
-   **Total**: ~$8/month (within free tier)

## Next Steps

1. Set up custom domain (optional)
2. Configure SSL (automatic with Railway)
3. Set up monitoring and alerts
4. Configure backups for database
