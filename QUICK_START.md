# 🚀 Quick Start Guide

## Running the Multi-Store POS System Locally

### Prerequisites
- Docker & Docker Compose
- Node.js 18+ (if running without Docker)
- Git

## Method 1: Docker (Recommended)

### 1. Clone and Setup
```bash
git clone <repository-url>
cd hm-erp
```

### 2. Start All Services
```bash
# This will start PostgreSQL, Redis, Backend, and Frontend
npm run docker:up

# Wait for services to start (about 2-3 minutes)
# Check logs: npm run docker:up -- -f
```

### 3. Initialize Database
```bash
# Generate Prisma client
cd backend
npx prisma generate

# Run database migrations
npx prisma migrate dev

# Seed with sample data (optional)
npx prisma db:seed
```

### 4. Access the Application
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:3001
- **Database**: localhost:5432 (PostgreSQL)
- **Redis**: localhost:6379

### 5. Create First User
Register at http://localhost:3000/register with:
- Email: admin@hmerp.com
- Password: Admin123!
- Role: Super Admin

## Method 2: Manual Installation

### 1. Install Dependencies
```bash
# Install root dependencies
npm install

# Install backend dependencies
cd backend && npm install && cd ..

# Install frontend dependencies
cd frontend && npm install && cd ..
```

### 2. Setup Database
```bash
# Make sure PostgreSQL is running on localhost:5432
cd backend

# Copy and configure .env file
cp .env.example .env

# Edit .env with your database credentials

# Generate Prisma client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed database (optional)
npx prisma db:seed

cd ..
```

### 3. Start Services

#### Terminal 1 - Backend
```bash
cd backend
npm run dev
# Backend will run on http://localhost:3001
```

#### Terminal 2 - Frontend
```bash
cd frontend
npm start
# Frontend will run on http://localhost:3000
```

## 🔐 Demo Accounts

### Admin Account
- **Email**: admin@hmerp.com
- **Password**: Admin123!
- **Role**: Super Admin

### Store Manager
- **Email**: manager@hmerp.com
- **Password**: Manager123!
- **Role**: Store Manager

### Cashier
- **Email**: cashier@hmerp.com
- **Password**: Cashier123!
- **Role**: Store Cashier

## 🧪 Testing the System

### 1. Authentication Flow
- ✅ Login with demo accounts
- ✅ Register new users
- ✅ Change password
- ✅ Profile management

### 2. Order Management
- ✅ Create new custom orders
- ✅ View order list with filters
- ✅ Update order status
- ✅ Approve/reject orders

### 3. Production Tracking
- ✅ View production dashboard
- ✅ Monitor active tasks
- ✅ Track worker productivity
- ✅ Stage performance metrics

### 4. Material Management
- ✅ Add materials to inventory
- ✅ Track stock levels
- ✅ Update stock manually
- ✅ View low stock alerts

### 5. POS Operations
- ✅ Add products to cart
- ✅ Process sales transactions
- ✅ Multiple payment methods
- ✅ Generate receipts

### 6. Inventory Management
- ✅ View multi-location inventory
- ✅ Create stock transfers
- ✅ Monitor stock levels
- ✅ Inventory valuation

## 🔧 Troubleshooting

### Database Connection Issues
```bash
# Check PostgreSQL status
docker-compose ps postgres

# View database logs
docker-compose logs postgres

# Reset database (WARNING: This deletes all data)
docker-compose down -v
docker-compose up -d postgres
```

### Port Conflicts
```bash
# Check what's using ports 3000, 3001, 5432, 6379
lsof -i :3000
lsof -i :3001
lsof -i :5432
lsof -i :6379

# Kill processes if needed
kill -9 <PID>
```

### Frontend Build Issues
```bash
# Clear node modules and reinstall
cd frontend
rm -rf node_modules package-lock.json
npm install
npm start
```

### Backend Issues
```bash
# Clear node modules and reinstall
cd backend
rm -rf node_modules package-lock.json
npm install
npx prisma generate
npm run dev
```

## 📱 Mobile Testing

The system is responsive and works on:
- ✅ Tablets (iPad, Android tablets)
- ✅ Mobile phones (responsive design)
- ✅ Desktop browsers (Chrome, Firefox, Safari, Edge)

## 🚀 Production Deployment

For production deployment, see the main README.md for:
- Environment variable configuration
- Security considerations
- SSL certificate setup
- Performance optimization
- Monitoring and logging

## 📞 Support

If you encounter issues:
1. Check the troubleshooting section above
2. View application logs: `docker-compose logs`
3. Check browser console for errors
4. Verify all services are running: `docker-compose ps`

## 🎯 Next Steps

Once running, you can:
1. Create test users with different roles
2. Add sample materials and products
3. Create test orders
4. Test the complete production workflow
5. Verify POS functionality
6. Test multi-user scenarios