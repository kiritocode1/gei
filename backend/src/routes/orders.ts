import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all order routes
router.use(authenticate);

// Validation schemas
const createOrderSchema = Joi.object({
  vendorId: commonSchemas.uuid,
  title: commonSchemas.name,
  description: Joi.string().max(1000).optional(),
  requirements: Joi.object().required(),
  specifications: Joi.object().optional(),
  locationAddress: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().required(),
  }).required(),
  images: Joi.array().items(Joi.string().uri()).optional(),
  estimatedQuantity: Joi.number().integer().min(1).required(),
  targetDate: Joi.date().iso().min('now').required(),
});

const updateOrderSchema = Joi.object({
  title: commonSchemas.name.optional(),
  description: Joi.string().max(1000).optional(),
  requirements: Joi.object().optional(),
  specifications: Joi.object().optional(),
  estimatedQuantity: Joi.number().integer().min(1).optional(),
  targetDate: Joi.date().iso().min('now').optional(),
  adminNotes: Joi.string().max(2000).optional(),
  totalEstimatedCost: Joi.number().precision(2).optional(),
  status: Joi.string().valid('DRAFT', 'SUBMITTED', 'APPROVED', 'ASSIGNED', 'IN_PRODUCTION', 'COMPLETED', 'CANCELLED').optional(),
});

const approveOrderSchema = Joi.object({
  adminNotes: Joi.string().max(2000).optional(),
  totalEstimatedCost: Joi.number().precision(2).required(),
});

const orderQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  status: Joi.string().optional(),
  vendorId: commonSchemas.uuid.optional(),
  orderTakerId: commonSchemas.uuid.optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  search: Joi.string().max(100).optional(),
});

// Generate unique order number
const generateOrderNumber = async () => {
  const prefix = 'ORD';
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');

  // Count orders for this month
  const count = await prisma.customOrder.count({
    where: {
      createdAt: {
        gte: new Date(date.getFullYear(), date.getMonth(), 1),
        lt: new Date(date.getFullYear(), date.getMonth() + 1, 1),
      },
    },
  });

  const sequence = String(count + 1).padStart(4, '0');
  return `${prefix}${year}${month}${sequence}`;
};

// Get all orders
router.get('/', authenticate, validateQuery(orderQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    status,
    vendorId,
    orderTakerId,
    startDate,
    endDate,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (status) where.status = status;
  if (vendorId) where.vendorId = vendorId;
  if (orderTakerId) where.orderTakerId = orderTakerId;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  if (search) {
    where.OR = [
      { orderNumber: { contains: search, mode: 'insensitive' } },
      { title: { contains: search, mode: 'insensitive' } },
      { vendor: { name: { contains: search, mode: 'insensitive' } } },
    ];
  }

  // Role-based filtering
  if (req.user!.role === 'ORDER_TAKER') {
    where.orderTakerId = req.user!.id;
  }

  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    prisma.customOrder.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        vendor: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
            phone: true,
          },
        },
        orderTaker: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        approver: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    }),
    prisma.customOrder.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      orders,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get order by ID
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const order = await prisma.customOrder.findUnique({
    where: { id },
    include: {
      vendor: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
          email: true,
          address: true,
        },
      },
      orderTaker: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          phone: true,
          email: true,
        },
      },
      approver: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      productionTracking: {
        include: {
          productionStage: {
            select: {
              id: true,
              name: true,
              sequenceOrder: true,
            },
          },
          location: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
          assignedWorker: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
        orderBy: { productionStage: { sequenceOrder: 'asc' } },
      },
      materialConsumption: {
        include: {
          material: {
            select: {
              id: true,
              name: true,
              code: true,
              unitOfMeasure: true,
            },
          },
        },
      },
      finishedProducts: {
        include: {
          inventory: true,
        },
      },
    },
  });

  if (!order) {
    throw createError('Order not found', 404);
  }

  // Order takers can only see their own orders
  if (req.user!.role === 'ORDER_TAKER' && order.orderTakerId !== req.user!.id) {
    throw createError('Access denied', 403);
  }

  res.json({
    success: true,
    data: { order },
  });
}));

// Create new order
router.post('/', authorize('SUPER_ADMIN', 'ORDER_TAKER'), validate(createOrderSchema), asyncHandler(async (req: AuthRequest, res) => {
  const orderData = req.body;
  const orderNumber = await generateOrderNumber();

  const order = await prisma.customOrder.create({
    data: {
      ...orderData,
      orderNumber,
      orderTakerId: req.user!.id,
      status: 'DRAFT',
    },
    include: {
      vendor: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
        },
      },
      orderTaker: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Order created successfully',
    data: { order },
  });
}));

// Update order
router.put('/:id', authorize('SUPER_ADMIN', 'ORDER_TAKER', 'PRODUCTION_ADMIN'), validate(updateOrderSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  // Check if order exists and user has permission
  const existingOrder = await prisma.customOrder.findUnique({
    where: { id },
  });

  if (!existingOrder) {
    throw createError('Order not found', 404);
  }

  // Order takers can only update their own orders and only in DRAFT status
  if (
    req.user!.role === 'ORDER_TAKER' &&
    (existingOrder.orderTakerId !== req.user!.id || existingOrder.status !== 'DRAFT')
  ) {
    throw createError('Access denied', 403);
  }

  // Production admins and super admins can't modify basic order details once in production
  if (
    ['PRODUCTION_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role) &&
    ['IN_PRODUCTION', 'COMPLETED'].includes(existingOrder.status) &&
    ['title', 'description', 'vendorId', 'estimatedQuantity'].some(key => updateData[key])
  ) {
    throw createError('Cannot modify order details once in production', 400);
  }

  const order = await prisma.customOrder.update({
    where: { id },
    data: updateData,
    include: {
      vendor: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
        },
      },
      orderTaker: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Order updated successfully',
    data: { order },
  });
}));

// Submit order for approval
router.put('/:id/submit', authorize('SUPER_ADMIN', 'ORDER_TAKER'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const order = await prisma.customOrder.findUnique({
    where: { id },
  });

  if (!order) {
    throw createError('Order not found', 404);
  }

  if (order.orderTakerId !== req.user!.id) {
    throw createError('Access denied', 403);
  }

  if (order.status !== 'DRAFT') {
    throw createError('Order can only be submitted from draft status', 400);
  }

  const updatedOrder = await prisma.customOrder.update({
    where: { id },
    data: { status: 'SUBMITTED' },
  });

  res.json({
    success: true,
    message: 'Order submitted for approval',
    data: { order: updatedOrder },
  });
}));

// Approve order
router.put('/:id/approve', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(approveOrderSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { adminNotes, totalEstimatedCost } = req.body;

  const order = await prisma.customOrder.findUnique({
    where: { id },
  });

  if (!order) {
    throw createError('Order not found', 404);
  }

  if (order.status !== 'SUBMITTED') {
    throw createError('Order can only be approved from submitted status', 400);
  }

  const updatedOrder = await prisma.customOrder.update({
    where: { id },
    data: {
      status: 'APPROVED',
      adminNotes,
      totalEstimatedCost,
      approvedBy: req.user!.id,
      approvedAt: new Date(),
    },
    include: {
      approver: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Order approved successfully',
    data: { order: updatedOrder },
  });
}));

// Reject order
router.put('/:id/reject', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { adminNotes } = req.body;

  if (!adminNotes || adminNotes.trim().length === 0) {
    throw createError('Rejection reason is required', 400);
  }

  const order = await prisma.customOrder.findUnique({
    where: { id },
  });

  if (!order) {
    throw createError('Order not found', 404);
  }

  if (order.status !== 'SUBMITTED') {
    throw createError('Order can only be rejected from submitted status', 400);
  }

  const updatedOrder = await prisma.customOrder.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      adminNotes,
      approvedBy: req.user!.id,
      approvedAt: new Date(),
    },
  });

  res.json({
    success: true,
    message: 'Order rejected',
    data: { order: updatedOrder },
  });
}));

// Cancel order
router.put('/:id/cancel', authorize('SUPER_ADMIN', 'ORDER_TAKER', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { reason } = req.body;

  const order = await prisma.customOrder.findUnique({
    where: { id },
  });

  if (!order) {
    throw createError('Order not found', 404);
  }

  // Check permissions based on role and status
  const canCancel =
    (req.user!.role === 'ORDER_TAKER' && order.orderTakerId === req.user!.id && ['DRAFT', 'SUBMITTED'].includes(order.status)) ||
    (['PRODUCTION_ADMIN', 'SUPER_ADMIN'].includes(req.user!.role) && !['COMPLETED', 'CANCELLED'].includes(order.status));

  if (!canCancel) {
    throw createError('Access denied or order cannot be cancelled', 403);
  }

  const updatedOrder = await prisma.customOrder.update({
    where: { id },
    data: {
      status: 'CANCELLED',
      adminNotes: reason || (order.adminNotes || '') + `\n\nCancelled by ${req.user!.firstName} ${req.user!.lastName} on ${new Date().toISOString()}`,
    },
  });

  res.json({
    success: true,
    message: 'Order cancelled',
    data: { order: updatedOrder },
  });
}));

export default router;