# 🔧 Railway.app Deployment Fix

The original deployment error was caused by npm not being available in the Nixpacks environment. Here are multiple solutions to fix this issue.

## ❌ Original Error
```
/bin/bash: line 1: npm: command not found
Dockerfile:20
ERROR: failed to build: failed to solve: process "/bin/bash -ol pipefail -c npm i" did not complete successfully: exit code: 127
```

## ✅ Solution 1: Fixed Nixpacks Configuration (Recommended)

The `nixpacks.toml` has been updated to include Node.js and npm:

```toml
[phases.setup]
nixPkgs = ["nodejs_20", "npm", "postgresql", "redis"]
aptPkgs = ["curl", "git"]

[phases.build]
cmds = [
  "cd backend && npm ci",
  "cd backend && npx prisma generate",
  "cd backend && npm run build",
  "cd ../frontend && npm ci",
  "cd ../frontend && npm run build"
]

[start]
cmd = "cd backend && npx prisma migrate deploy && npm start"
```

## ✅ Solution 2: Docker-based Deployment

Use `Dockerfile.railway` and `railway.docker.toml` for more control:

### Steps:
1. Rename `railway.docker.toml` to `railway.toml`
2. Update the build configuration in Railway dashboard to use Docker

### Railway.toml:
```toml
[build]
builder = "DOCKERFILE"
dockerfilePath = "Dockerfile.railway"

[deploy]
healthcheckPath = "/health"
restartPolicyType = "on_failure"
```

## ✅ Solution 3: Simplified Nixpacks

Use the `.nixpacks.toml` file (Railway will pick this up automatically):

```toml
[phases.setup]
nixPkgs = ["nodejs_20", "npm"]
aptPkgs = ["curl", "git"]

[phases.build]
cmds = [
  "cd backend && npm ci",
  "cd backend && npx prisma generate",
  "cd backend && npm run build",
  "cd ../frontend && npm ci",
  "cd ../frontend && npm run build"
]

[start]
cmd = "cd backend && npx prisma migrate deploy && npm start"
```

## 🔧 Railway Environment Variables

Make sure these are set in your Railway dashboard:

```env
NODE_ENV=production
PORT=3000
DATABASE_URL=${{postgresql.DATABASE_URL}}
REDIS_URL=${{redis.REDIS_URL}}
JWT_SECRET=your-super-secret-jwt-key-here
JWT_REFRESH_SECRET=your-super-secret-refresh-key-here
FRONTEND_URL=https://your-app-name.railway.app
```

## 🚀 Deployment Steps

### Using Nixpacks (Solution 1):
1. Ensure `nixpacks.toml` is configured correctly
2. Push changes to GitHub
3. Railway will auto-deploy with the new configuration

### Using Docker (Solution 2):
1. Rename `railway.docker.toml` to `railway.toml`
2. Ensure `Dockerfile.railway` is in root
3. Push changes to GitHub
4. Railway will use Docker instead of Nixpacks

## 🔍 Verification Commands

After deployment, test these endpoints:

```bash
# Health check
curl https://your-app-name.railway.app/health

# API test
curl https://your-app-name.railway.app/api/auth/me

# Frontend
curl -I https://your-app-name.railway.app
```

## 🐛 Troubleshooting

### If npm is still not found:
1. Try Docker approach (Solution 2)
2. Check Railway build logs for specific errors
3. Ensure Node.js version is compatible

### If build fails:
1. Check that all dependencies are in package.json
2. Verify TypeScript compilation works locally
3. Check Prisma schema is valid

### If app won't start:
1. Check database migrations ran successfully
2. Verify environment variables are set
3. Check application logs in Railway dashboard

## 📋 Pre-Deployment Checklist

- [ ] `nixpacks.toml` configured with nodejs_20 and npm
- [ ] `railway.toml` has correct start command
- [ ] Environment variables configured in Railway dashboard
- [ ] PostgreSQL and Redis services added in Railway
- [ ] Code pushed to GitHub repository
- [ ] Railway connected to correct repository and branch

## 🎯 Expected Build Process

With the fix, Railway should now:

1. ✅ Install Node.js 20 and npm
2. ✅ Install backend dependencies
3. ✅ Generate Prisma client
4. ✅ Build backend TypeScript
5. ✅ Install and build frontend
6. ✅ Run database migrations
7. ✅ Start the application
8. ✅ Pass health checks

The deployment should now succeed without the "npm: command not found" error!