# 🏭 HM-ERP: Complete Multi-Store POS & Manufacturing System

A comprehensive Enterprise Resource Planning (ERP) system designed for multi-store retail operations with integrated custom order manufacturing capabilities.

## 🌟 System Overview

HM-ERP is a full-stack business management solution that handles the complete workflow from custom order manufacturing to retail distribution across multiple store locations. Built with modern technologies and best practices for scalability and reliability.

### Key Features

🏪 **Multi-Store Point of Sale**
- Complete POS interface with barcode scanning
- Multiple payment methods (cash, card, UPI, bank transfer)
- Real-time inventory updates
- Receipt generation and customer management

🏭 **Manufacturing & Production**
- Custom order management and tracking
- Bill of Materials (BOM) management
- Production workflow monitoring
- Quality control inspections
- Material consumption tracking

📦 **Inventory Management**
- Multi-location inventory tracking
- Real-time stock updates
- Low stock alerts and reporting
- Stock transfers between locations
- Material and product categorization

👥 **User Management & Security**
- Role-based access control (7 user types)
- JWT authentication with refresh tokens
- Comprehensive permissions system
- Secure password management

📊 **Analytics & Reporting**
- Sales analytics and insights
- Production efficiency metrics
- Inventory reports and forecasts
- Financial summaries and dashboards

## 🏗️ Architecture & Technology Stack

### Backend
- **Runtime**: Node.js 18+
- **Framework**: Express.js with TypeScript
- **Database**: PostgreSQL 14+
- **ORM**: Prisma
- **Cache**: Redis
- **Authentication**: JWT with refresh tokens
- **File Storage**: Local/Cloud storage
- **Validation**: Joi
- **Real-time**: Socket.io

### Frontend
- **Framework**: React 18+ with TypeScript
- **UI Library**: Material-UI (MUI) v5
- **State Management**: React Query + Context
- **Routing**: React Router v6
- **Forms**: React Hook Form + Yup
- **Charts**: Chart.js / Recharts
- **Build Tool**: Vite

### DevOps & Deployment
- **Containerization**: Docker & Docker Compose
- **Process Management**: PM2
- **Environment**: Node.js
- **Deployment**: Railway.app, Heroku, or VPS
- **Monitoring**: Health checks and logging

## 📋 Database Schema

The system uses PostgreSQL with the following key entities:

### Core Entities
- **Users**: Employee and customer management
- **Organizations**: Company/store information
- **Locations**: Multi-location inventory and operations
- **Products**: Finished goods with pricing and tracking
- **Materials**: Raw materials for manufacturing
- **Orders**: Custom orders and production management
- **Sales**: Retail transactions and POS data
- **Inventory**: Multi-location stock tracking

### Supporting Tables
- BOM (Bill of Materials)
- Production batches and stages
- Quality inspections
- Vendor management
- Financial transactions
- Notifications and logs

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Redis 6+
- Docker & Docker Compose (optional)

### Local Development Setup

1. **Clone the repository**
```bash
git clone <repository-url>
cd hm-erp
```

2. **Environment Configuration**
```bash
# Backend environment
cd backend
cp .env.example .env
# Edit .env with your database credentials

# Frontend environment
cd ../frontend
cp .env.example .env
# Edit .env with your API endpoints
```

3. **Install Dependencies**
```bash
# Backend dependencies
cd backend
npm install

# Frontend dependencies
cd ../frontend
npm install
```

4. **Database Setup**
```bash
cd backend
npx prisma migrate dev
npx prisma generate
npx prisma db seed
```

5. **Start Development Servers**
```bash
# Start backend (port 5000)
cd backend
npm run dev

# Start frontend (port 3000) - in another terminal
cd frontend
npm run dev
```

### Docker Development Setup

```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

## 🔐 Authentication & Security

### User Roles & Permissions

1. **SUPER_ADMIN**: Complete system access
2. **ADMIN**: Organization-level management
3. **MANAGER**: Store operations management
4. **SUPERVISOR**: Team and workflow supervision
5. **EMPLOYEE**: Basic operations access
6. **VENDOR**: Vendor portal access
7. **CUSTOMER**: Customer portal access

### Authentication Flow
- JWT access tokens (15 min expiry)
- Refresh tokens (7 days expiry)
- Secure password hashing with bcrypt
- Rate limiting and brute force protection

## 📱 Module Guides

### Point of Sale (POS)
- **Location**: `/pos`
- **Features**: Product search, cart management, payment processing
- **Hardware**: Barcode scanner, receipt printer support
- **Mobile**: Responsive design for tablets

### Order Management
- **Location**: `/orders`
- **Features**: Custom orders, production tracking, status updates
- **Workflow**: Quote → Order → Production → Delivery

### Inventory Management
- **Location**: `/inventory`
- **Features**: Stock tracking, transfers, adjustments
- **Real-time**: Live inventory updates across locations

### Production Management
- **Location**: `/production`
- **Features**: BOM management, production batches, quality control
- **Tracking**: Material consumption and production efficiency

### Reporting & Analytics
- **Location**: `/dashboard`
- **Features**: Sales reports, production metrics, financial summaries
- **Exports**: PDF, Excel, CSV formats

## 🔧 Configuration

### Environment Variables

#### Backend (.env)
```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/hm_erp"

# Redis
REDIS_URL="redis://localhost:6379"

# JWT
JWT_SECRET="your-super-secret-jwt-key"
JWT_REFRESH_SECRET="your-refresh-token-secret"

# Server
PORT=5000
NODE_ENV="development"

# File Upload
UPLOAD_DIR="uploads"
MAX_FILE_SIZE=5242880

# Email (optional)
SMTP_HOST=""
SMTP_PORT=587
SMTP_USER=""
SMTP_PASS=""

# External APIs
GOOGLE_CLIENT_ID=""
GOOGLE_CLIENT_SECRET=""
```

#### Frontend (.env)
```env
VITE_API_URL=http://localhost:5000
VITE_API_VERSION=v1
VITE_APP_NAME="HM-ERP"
VITE_APP_VERSION="1.0.0"
```

## 🚀 Deployment

### Railway.app Deployment

1. **Connect Repository**
   - Push code to GitHub repository
   - Connect repository to Railway.app

2. **Configure Environment**
   - Set `NODE_ENV=production`
   - Configure database and Redis URLs
   - Set JWT secrets

3. **Build Settings**
   - Railway will auto-detect Node.js project
   - Uses `nixpacks.toml` for build configuration
   - Health check at `/health`

### Docker Production Deployment

```bash
# Build production images
docker-compose -f docker-compose.prod.yml build

# Start production services
docker-compose -f docker-compose.prod.yml up -d
```

### VPS/Cloud Deployment

```bash
# Install dependencies
sudo apt update
sudo apt install postgresql redis-server nginx

# Clone and setup application
git clone <repository-url>
cd hm-erp
npm install --production

# Setup process manager
npm install -g pm2
pm2 start ecosystem.config.js
```

## 📊 API Documentation

### Authentication Endpoints
- `POST /api/auth/register` - User registration
- `POST /api/auth/login` - User login
- `POST /api/auth/refresh` - Refresh access token
- `POST /api/auth/logout` - User logout

### Core API Endpoints
- `GET /api/products` - List products
- `POST /api/products` - Create product
- `GET /api/orders` - List orders
- `POST /api/sales` - Create sale
- `GET /api/inventory` - Inventory status

### Quick Actions
- `GET /api/quick-actions/product/lookup/:identifier` - Product search
- `GET /api/quick-actions/stock-check/:locationId/:productId` - Stock check
- `GET /api/quick-actions/sales-summary/:locationId` - Daily sales

## 🧪 Testing

### Backend Tests
```bash
cd backend
npm test                    # Run all tests
npm run test:watch         # Watch mode
npm run test:coverage      # Coverage report
```

### Frontend Tests
```bash
cd frontend
npm test                   # Run all tests
npm run test:watch        # Watch mode
npm run test:coverage     # Coverage report
```

### E2E Testing
```bash
npm run test:e2e          # End-to-end tests
```

## 🔍 Monitoring & Logging

### Application Logs
- **Development**: Console output with Winston
- **Production**: File-based logging with rotation
- **Levels**: Error, Warn, Info, Debug

### Health Checks
- `GET /health` - Basic health check
- `GET /health/detailed` - Detailed system status
- Database connectivity checks
- Redis connectivity checks

### Performance Monitoring
- Request/response logging
- Database query performance
- Memory usage tracking
- API rate limiting

## 📚 Feature Development

### Adding New Modules

1. **Database Schema**
```prisma
model NewModule {
  id        String   @id @default(cuid())
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
  // Add your fields
}
```

2. **API Routes**
```typescript
// backend/src/routes/newModule.ts
router.get('/', authenticate, asyncHandler(async (req, res) => {
  // Implementation
}));
```

3. **Frontend Components**
```typescript
// frontend/src/pages/NewModule/index.tsx
export const NewModulePage: React.FC = () => {
  // Implementation
};
```

### Code Standards
- **TypeScript**: Strict mode enabled
- **ESLint**: Airbnb configuration
- **Prettier**: Code formatting
- **Husky**: Pre-commit hooks
- **Conventional Commits**: Standardized commit messages

## 🐛 Troubleshooting

### Common Issues

**Database Connection Errors**
- Verify PostgreSQL is running
- Check DATABASE_URL format
- Ensure database exists

**Redis Connection Errors**
- Verify Redis is running
- Check REDIS_URL format
- Test with `redis-cli ping`

**Authentication Issues**
- Check JWT secrets are set
- Verify token expiry times
- Clear browser cookies/storage

**Build Errors**
- Clear node_modules and reinstall
- Check Node.js version compatibility
- Verify environment variables

### Performance Optimization

**Database Indexes**
```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_product_sku ON products(sku);
CREATE INDEX idx_order_status ON orders(status);
```

**Caching Strategy**
- Redis for session storage
- Application-level caching
- CDN for static assets

## 📞 Support

### Documentation
- API docs: `/api-docs`
- Database schema: `prisma/schema.prisma`
- Component documentation: Inline JSDoc

### Getting Help
1. Check this documentation
2. Review GitHub issues
3. Check application logs
4. Contact development team

## 🗺️ Roadmap

### Version 1.1 (Planned)
- [ ] Mobile app (React Native)
- [ ] Advanced reporting dashboard
- [ ] Integration with payment gateways
- [ ] SMS/email notifications

### Version 1.2 (Future)
- [ ] AI-powered inventory forecasting
- [ ] Advanced manufacturing planning
- [ ] Multi-currency support
- [ ] Advanced user permissions

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

---

**Built with ❤️ for modern manufacturing and retail operations**