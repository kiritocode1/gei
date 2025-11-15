import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all customer routes
router.use(authenticate);

// Validation schemas
const createCustomerSchema = Joi.object({
  name: commonSchemas.name,
  type: Joi.string().valid('CUSTOMER', 'VENDOR').required(),
  contactPerson: Joi.string().max(100).optional(),
  phone: commonSchemas.phone,
  email: Joi.string().email().optional(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().required(),
  }).optional(),
  businessType: Joi.string().max(100).optional(),
  paymentTerms: Joi.string().max(200).optional(),
});

const updateCustomerSchema = Joi.object({
  name: commonSchemas.name.optional(),
  type: Joi.string().valid('CUSTOMER', 'VENDOR').optional(),
  contactPerson: Joi.string().max(100).optional(),
  phone: commonSchemas.phone.optional(),
  email: Joi.string().email().allow(null).optional(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().required(),
  }).optional(),
  businessType: Joi.string().max(100).optional(),
  paymentTerms: Joi.string().max(200).optional(),
  isActive: Joi.boolean().optional(),
});

const customerQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  type: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  search: Joi.string().max(100).optional(),
});

// Get all customers
router.get('/', authenticate, validateQuery(customerQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'name',
    sortOrder,
    type,
    isActive,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (type) where.type = type;
  if (isActive !== undefined) where.isActive = isActive;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { contactPerson: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
    }),
    prisma.customer.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      customers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get customer by ID
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const customer = await prisma.customer.findUnique({
    where: { id },
    include: {
      orders: {
        select: {
          id: true,
          orderNumber: true,
          title: true,
          status: true,
          totalEstimatedCost: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' },
        take: 5,
      },
      sales: {
        select: {
          id: true,
          saleDate: true,
          totalAmount: true,
          paymentStatus: true,
        },
        orderBy: { saleDate: 'desc' },
        take: 5,
      },
    },
  });

  if (!customer) {
    throw createError('Customer not found', 404);
  }

  res.json({
    success: true,
    data: { customer },
  });
}));

// Create new customer
router.post('/', authorize('SUPER_ADMIN', 'ORDER_TAKER', 'STORE_MANAGER'), validate(createCustomerSchema), asyncHandler(async (req: AuthRequest, res) => {
  const customerData = req.body;

  const customer = await prisma.customer.create({
    data: customerData,
  });

  res.status(201).json({
    success: true,
    message: 'Customer created successfully',
    data: { customer },
  });
}));

// Update customer
router.put('/:id', authorize('SUPER_ADMIN', 'ORDER_TAKER', 'STORE_MANAGER'), validate(updateCustomerSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const customer = await prisma.customer.update({
    where: { id },
    data: updateData,
  });

  res.json({
    success: true,
    message: 'Customer updated successfully',
    data: { customer },
  });
}));

// Delete customer (soft delete)
router.delete('/:id', authorize('SUPER_ADMIN', 'ORDER_TAKER', 'STORE_MANAGER'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Check if customer has active orders or sales
  const [activeOrders, activeSales] = await Promise.all([
    prisma.customOrder.count({
      where: {
        vendorId: id,
        status: { notIn: ['COMPLETED', 'CANCELLED'] }
      },
    }),
    prisma.sale.count({
      where: { customerId: id },
    }),
  ]);

  if (activeOrders > 0 || activeSales > 0) {
    throw createError('Cannot delete customer with active orders or sales history', 400);
  }

  await prisma.customer.update({
    where: { id },
    data: { isActive: false },
  });

  res.json({
    success: true,
    message: 'Customer deactivated successfully',
  });
}));

// Get customer orders
router.get('/:id/orders', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { page = 1, limit = 20, status } = req.query as any;

  const skip = (page - 1) * limit;
  const where: any = { vendorId: id };

  if (status) where.status = status;

  const [orders, total] = await Promise.all([
    prisma.customOrder.findMany({
      where,
      skip,
      take: limit,
      include: {
        orderTaker: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    }),
    prisma.customOrder.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get customer sales (for retail customers)
router.get('/:id/sales', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { page = 1, limit = 20, startDate, endDate } = req.query as any;

  const skip = (page - 1) * limit;
  const where: any = { customerId: id };

  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = new Date(startDate);
    if (endDate) where.saleDate.lte = new Date(endDate);
  }

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      skip,
      take: limit,
      include: {
        storeLocation: {
          select: {
            id: true,
            name: true,
          },
        },
        cashier: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        items: {
          include: {
            product: {
              select: {
                id: true,
                productName: true,
                sku: true,
              },
            },
          },
        },
      },
      orderBy: { saleDate: 'desc' },
    }),
    prisma.sale.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      sales,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

export default router;