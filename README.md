# HM ERP - Multi-Store Point of Sale (POS) System

A comprehensive custom order manufacturing and multi-store Point of Sale (POS) system that handles custom order intake from vendors, tracks production through multiple stages, manages material inventory, and distributes finished goods to multiple retail store locations for sale.

## 🚀 Features

### Core Modules
- **Order Management** - Custom order intake, approval, and assignment workflow
- **Production Tracking** - Multi-stage production with time and checklist management
- **Material Management** - Raw material inventory and consumption tracking with auto-calculations
- **Product Costing** - BOM (Bill of Materials) management with material, labor, and overhead costs
- **Store Distribution** - Finished goods allocation to retail locations with AI-powered suggestions
- **Point of Sale (POS)** - Complete POS interface for each store with barcode scanning and multiple payment methods
- **Inventory System** - Real-time inventory tracking across all locations with automated reservations
- **Reporting & Analytics** - Production efficiency, sales performance, and business intelligence

### User Roles & Permissions
- **Super Admin** - Full system access and oversight
- **Order Taker** - Mobile-friendly vendor visit and order capture
- **Production Admin** - Order approval, cost estimation, and production planning
- **Production Worker** - Stage-specific task execution with time tracking
- **Warehouse Manager** - Material inventory and distribution management
- **Store Manager** - Retail store operations, staff management, and inventory requests
- **Store Cashier** - POS operations and sales processing

### Key Capabilities
- 🏭 **Multi-Stage Production Tracking** - Complete workflow from order to delivery
- 📱 **Mobile Order Capture** - Field-friendly order taking with offline support
- 📊 **Real-Time Analytics** - Live dashboards and performance metrics
- 🏪 **Multi-Store Management** - Centralized control of multiple retail locations
- 💰 **Automated Costing** - Dynamic pricing based on materials, labor, and overhead
- 📦 **Smart Distribution** - AI-powered inventory allocation to stores
- 🛒 **Modern POS** - Barcode scanning, multiple payments, and receipt printing
- 🔒 **Role-Based Security** - Comprehensive access control and audit trails

## 🏗️ Technology Stack

### Backend
- **Node.js** with Express.js - RESTful API server
- **PostgreSQL** - Primary database with ACID compliance
- **Prisma ORM** - Type-safe database management
- **Redis** - Caching and session storage
- **JWT Authentication** - Secure token-based auth with role-based access
- **Socket.io** - Real-time production updates

### Frontend
- **React.js** with TypeScript - Modern, type-safe UI
- **Material-UI (MUI)** - Professional design system
- **React Query** - Efficient server state management
- **React Router** - Client-side routing
- **Chart.js** - Interactive analytics dashboards
- **React Hook Form** - Form management with validation

### Infrastructure
- **Docker** - Containerized deployment
- **Nginx** - Load balancing and SSL termination
- **AWS S3** - File and image storage
- **GitHub Actions** - CI/CD pipeline

## 📋 System Requirements

- Node.js 18+
- PostgreSQL 15+
- Redis 7+
- Docker & Docker Compose

## 🚀 Quick Start

### Using Docker (Recommended)

1. **Clone the repository**
```bash
git clone <repository-url>
cd hm-erp
```

2. **Set up environment variables**
```bash
cp backend/.env.example backend/.env
# Edit backend/.env with your database and security configurations
```

3. **Start with Docker Compose**
```bash
# Start all services
npm run docker:up

# View logs
docker-compose logs -f

# Stop services
npm run docker:down
```

4. **Access the application**
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001
- API Health Check: http://localhost:3001/health

### Manual Installation

1. **Install dependencies**
```bash
npm run setup
```

2. **Set up the database**
```bash
cd backend
npx prisma migrate dev
npx prisma db:seed
```

3. **Start development servers**
```bash
# Start both frontend and backend
npm run dev

# Or start individually
npm run dev:server  # Backend on port 3001
npm run dev:client  # Frontend on port 3000
```

## 📚 API Documentation

### Authentication Endpoints
- `POST /api/auth/login` - User login
- `POST /api/auth/register` - User registration
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - User logout

### Core Endpoints
- `GET /api/orders` - List orders with filtering
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id/approve` - Approve order
- `GET /api/production/tasks` - Production tasks
- `GET /api/materials` - Materials inventory
- `POST /api/sales` - Process sale
- `GET /api/inventory` - Multi-location inventory

For complete API documentation, see the Swagger UI at `http://localhost:3001/api-docs` (when running).

## 🗄️ Database Schema

The system uses a comprehensive relational schema with the following key entities:

- **Users & Roles** - Authentication and authorization
- **Customers/Vendors** - Customer and vendor management
- **Custom Orders** - Order lifecycle management
- **Production Tracking** - Multi-stage production workflow
- **Materials & BOM** - Raw material and bill of materials
- **Inventory** - Multi-location stock tracking
- **Sales & POS** - Retail transactions
- **Locations** - Production sites, warehouses, and stores

See `backend/prisma/schema.prisma` for the complete schema definition.

## 🧪 Development

### Database Management
```bash
# Generate Prisma client
npm run db:generate

# Create new migration
npm run db:migrate

# View database in browser
npm run db:studio

# Seed database with sample data
npm run db:seed
```

### Testing
```bash
# Run all tests
npm test

# Run backend tests
npm run test:server

# Run frontend tests
npm run test:client
```

### Code Quality
```bash
# Lint code
npm run lint

# Format code
npm run format
```

## 📊 Reports & Analytics

The system includes comprehensive reporting capabilities:

### Production Reports
- Order lifecycle and efficiency metrics
- Stage completion times and bottlenecks
- Worker productivity analysis
- Material consumption patterns

### Sales Reports
- Revenue and profit analysis by store
- Top-selling products and categories
- Payment method breakdown
- Customer purchase history

### Inventory Reports
- Stock valuation across locations
- Low stock alerts and reorder suggestions
- Transfer and movement tracking
- Cost analysis and margins

## 🔒 Security Features

- **JWT Authentication** with refresh tokens
- **Role-Based Access Control (RBAC)**
- **API Rate Limiting** by user role
- **Input Validation** and sanitization
- **SQL Injection Protection**
- **CORS Configuration**
- **Security Headers** (HSTS, CSP, etc.)
- **Audit Trail** for all critical operations

## 📱 Mobile Support

The system includes a mobile-friendly interface for order takers:
- Responsive design optimized for tablets and phones
- Offline data synchronization
- Camera integration for product/location photos
- GPS location tracking for vendor visits
- Push notifications for order updates

## 🚀 Deployment

### Production Docker Deployment
```bash
# Build and deploy
docker-compose -f docker-compose.prod.yml up -d

# View status
docker-compose ps
```

### Environment Variables
Key production environment variables:
- `DATABASE_URL` - PostgreSQL connection string
- `REDIS_URL` - Redis connection string
- `JWT_SECRET` - JWT signing secret
- `FRONTEND_URL` - Frontend application URL
- `NODE_ENV=production`

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 📞 Support

For support and questions:
- Create an issue on GitHub
- Email: support@hm-erp.com
- Documentation: [docs.hm-erp.com](https://docs.hm-erp.com)

## 🔮 Roadmap

### Upcoming Features
- **Advanced Analytics** - Machine learning for demand forecasting
- **Mobile App** - React Native app for field operations
- **API Integrations** - QuickBooks, Shopify, and accounting software
- **Advanced Reporting** - Custom report builder
- **Multi-Currency** - International store support
- **Barcode Generation** - Custom label printing

### Version History
- **v1.0.0** - Core POS and production management
- **v1.1.0** - Advanced analytics and reporting
- **v1.2.0** - Mobile app and offline support
- **v2.0.0** - Multi-currency and international support

---

**Built with ❤️ for manufacturing and retail businesses**