import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all sales routes
router.use(authenticate);

// Validation schemas
const createSaleSchema = Joi.object({
  storeLocationId: commonSchemas.uuid.required(),
  customerId: commonSchemas.uuid.allow(null).optional(),
  items: Joi.array().items(
    Joi.object({
      productId: commonSchemas.uuid.required(),
      quantity: Joi.number().integer().min(1).required(),
      unitPrice: Joi.number().precision(2).min(0).required(),
      discountPercentage: Joi.number().precision(2).min(0).max(100).default(0),
    })
  ).min(1).required(),
  subtotal: Joi.number().precision(2).min(0).required(),
  taxAmount: Joi.number().precision(2).min(0).default(0),
  discountAmount: Joi.number().precision(2).min(0).default(0),
  totalAmount: Joi.number().precision(2).min(0).required(),
  paymentMethod: Joi.string().valid('CASH', 'CARD', 'MOBILE', 'CREDIT').required(),
  paymentStatus: Joi.string().valid('PAID', 'PARTIAL', 'PENDING').default('PAID'),
});

const createReturnSchema = Joi.object({
  originalSaleId: commonSchemas.uuid.required(),
  items: Joi.array().items(
    Joi.object({
      saleItemId: commonSchemas.uuid.required(),
      quantity: Joi.number().integer().min(1).required(),
      reason: Joi.string().max(200).required(),
    })
  ).min(1).required(),
  refundAmount: Joi.number().precision(2).min(0).required(),
  refundMethod: Joi.string().valid('CASH', 'CARD', 'MOBILE', 'CREDIT').required(),
});

const saleQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  storeLocationId: commonSchemas.uuid.optional(),
  customerId: commonSchemas.uuid.optional(),
  cashierId: commonSchemas.uuid.optional(),
  paymentMethod: Joi.string().optional(),
  paymentStatus: Joi.string().optional(),
  status: Joi.string().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  search: Joi.string().max(100).optional(),
});

// Create a new sale
router.post('/', authorize('SUPER_ADMIN', 'STORE_MANAGER', 'STORE_CASHIER'), validate(createSaleSchema), asyncHandler(async (req: AuthRequest, res) => {
  const saleData = req.body;

  // Verify store location access
  if (req.user!.role === 'STORE_CASHIER' && req.user!.defaultLocation !== saleData.storeLocationId) {
    throw createError('Can only create sales for your assigned store', 403);
  }

  if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation && req.user!.defaultLocation !== saleData.storeLocationId) {
    throw createError('Can only create sales for your assigned store', 403);
  }

  // Check inventory availability for all items
  for (const item of saleData.items) {
    const inventory = await prisma.inventory.findFirst({
      where: {
        productId: item.productId,
        locationId: saleData.storeLocationId,
      },
    });

    if (!inventory) {
      throw createError(`Product not found in inventory`, 404);
    }

    const availableQuantity = inventory.quantity - inventory.quantityReserved;
    if (item.quantity > availableQuantity) {
      throw createError(`Insufficient inventory for product. Available: ${availableQuantity}, Requested: ${item.quantity}`, 400);
    }
  }

  // Create sale and update inventory in a transaction
  const result = await prisma.$transaction(async (tx) => {
    // Create the sale
    const sale = await tx.sale.create({
      data: {
        storeLocationId: saleData.storeLocationId,
        cashierId: req.user!.id,
        customerId: saleData.customerId,
        subtotal: saleData.subtotal,
        taxAmount: saleData.taxAmount,
        discountAmount: saleData.discountAmount,
        totalAmount: saleData.totalAmount,
        paymentMethod: saleData.paymentMethod,
        paymentStatus: saleData.paymentStatus,
        status: 'COMPLETED',
      },
    });

    // Create sale items and update inventory
    for (const item of saleData.items) {
      const lineTotal = item.quantity * item.unitPrice * (1 - item.discountPercentage / 100);

      // Create sale item
      await tx.saleItem.create({
        data: {
          saleId: sale.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discountPercentage: item.discountPercentage,
          lineTotal,
        },
      });

      // Update inventory
      const inventory = await tx.inventory.findFirst({
        where: {
          productId: item.productId,
          locationId: saleData.storeLocationId,
        },
      });

      if (inventory) {
        await tx.inventory.update({
          where: { id: inventory.id },
          data: {
            quantity: inventory.quantity - item.quantity,
            lastUpdated: new Date(),
            updatedBy: req.user!.id,
          },
        });
      }
    }

    return sale;
  });

  // Fetch the complete sale with relations
  const completeSale = await prisma.sale.findUnique({
    where: { id: result.id },
    include: {
      storeLocation: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      cashier: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      customer: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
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
  });

  res.status(201).json({
    success: true,
    message: 'Sale completed successfully',
    data: { sale: completeSale },
  });
}));

// Get sales
router.get('/', authenticate, validateQuery(saleQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'saleDate',
    sortOrder,
    storeLocationId,
    customerId,
    cashierId,
    paymentMethod,
    paymentStatus,
    status,
    startDate,
    endDate,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (storeLocationId) where.storeLocationId = storeLocationId;
  if (customerId) where.customerId = customerId;
  if (cashierId) where.cashierId = cashierId;
  if (paymentMethod) where.paymentMethod = paymentMethod;
  if (paymentStatus) where.paymentStatus = paymentStatus;
  if (status) where.status = status;

  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = new Date(startDate);
    if (endDate) where.saleDate.lte = new Date(endDate);
  }

  if (search) {
    where.OR = [
      { customer: { name: { contains: search, mode: 'insensitive' } } },
      { items: { some: { product: { productName: { contains: search, mode: 'insensitive' } } } } },
    ];
  }

  // Store managers and cashiers can only see sales from their store
  if (['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) && req.user!.defaultLocation) {
    where.storeLocationId = req.user!.defaultLocation;
  }

  const skip = (page - 1) * limit;

  const [sales, total] = await Promise.all([
    prisma.sale.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        storeLocation: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
        cashier: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        customer: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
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
    }),
    prisma.sale.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      sales,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get sale by ID
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const sale = await prisma.sale.findUnique({
    where: { id },
    include: {
      storeLocation: {
        select: {
          id: true,
          name: true,
          type: true,
          address: true,
          phone: true,
        },
      },
      cashier: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
      customer: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
          email: true,
          address: true,
        },
      },
      items: {
        include: {
          product: {
            select: {
              id: true,
              productName: true,
              sku: true,
              images: true,
            },
          },
          inventory: {
            select: {
              id: true,
              batchId: true,
            },
          },
        },
      },
    },
  });

  if (!sale) {
    throw createError('Sale not found', 404);
  }

  // Store managers and cashiers can only see sales from their store
  if (
    ['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) &&
    req.user!.defaultLocation &&
    sale.storeLocationId !== req.user!.defaultLocation
  ) {
    throw createError('Access denied', 403);
  }

  res.json({
    success: true,
    data: { sale },
  });
}));

// Process returns
router.post('/returns', authorize('SUPER_ADMIN', 'STORE_MANAGER', 'STORE_CASHIER'), validate(createReturnSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { originalSaleId, items, refundAmount, refundMethod } = req.body;

  // Get original sale
  const originalSale = await prisma.sale.findUnique({
    where: { id: originalSaleId },
    include: {
      items: true,
      storeLocation: true,
    },
  });

  if (!originalSale) {
    throw createError('Original sale not found', 404);
  }

  // Check return window (30 days)
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  if (originalSale.saleDate < thirtyDaysAgo) {
    throw createError('Returns are only allowed within 30 days of purchase', 400);
  }

  // Verify store location access
  if (
    ['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) &&
    req.user!.defaultLocation &&
    req.user!.defaultLocation !== originalSale.storeLocationId
  ) {
    throw createError('Can only process returns for your assigned store', 403);
  }

  // Process return in transaction
  await prisma.$transaction(async (tx) => {
    for (const returnItem of items) {
      const originalItem = originalSale.items.find(item => item.id === returnItem.saleItemId);

      if (!originalItem) {
        throw createError('Sale item not found', 404);
      }

      if (returnItem.quantity > originalItem.quantity) {
        throw createError('Cannot return more items than originally purchased', 400);
      }

      // Update inventory
      const inventory = await tx.inventory.findFirst({
        where: {
          productId: originalItem.productId,
          locationId: originalSale.storeLocationId,
        },
      });

      if (inventory) {
        await tx.inventory.update({
          where: { id: inventory.id },
          data: {
            quantity: inventory.quantity + returnItem.quantity,
            lastUpdated: new Date(),
            updatedBy: req.user!.id,
          },
        });
      }
    }

    // Update original sale status
    await tx.sale.update({
      where: { id: originalSaleId },
      data: { status: 'RETURNED' },
    });
  });

  res.json({
    success: true,
    message: 'Return processed successfully',
    data: {
      originalSaleId,
      itemsReturned: items.length,
      refundAmount,
      refundMethod,
    },
  });
}));

// Get daily sales summary
router.get('/summary/daily', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { storeLocationId, startDate, endDate } = req.query as any;

  const where: any = { status: 'COMPLETED' };

  // Filter by date range
  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = new Date(startDate);
    if (endDate) where.saleDate.lte = new Date(endDate);
  } else {
    // Default to today
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
    where.saleDate = { gte: startOfDay, lt: endOfDay };
  }

  // Filter by store location
  if (storeLocationId) {
    where.storeLocationId = storeLocationId;
  } else if (['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) && req.user!.defaultLocation) {
    where.storeLocationId = req.user!.defaultLocation;
  }

  const summary = await prisma.sale.groupBy({
    by: ['saleDate'],
    where,
    _count: {
      id: true,
    },
    _sum: {
      subtotal: true,
      taxAmount: true,
      discountAmount: true,
      totalAmount: true,
    },
    orderBy: { saleDate: 'desc' },
  });

  // Get payment method breakdown
  const paymentBreakdown = await prisma.sale.groupBy({
    by: ['paymentMethod'],
    where,
    _count: {
      id: true,
    },
    _sum: {
      totalAmount: true,
    },
  });

  res.json({
    success: true,
    data: {
      summary,
      paymentBreakdown,
    },
  });
}));

// Get top selling products
router.get('/analytics/top-products', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { storeLocationId, limit = 10, startDate, endDate } = req.query as any;

  const where: any = {};

  // Build sale filters
  const saleWhere: any = { status: 'COMPLETED' };

  if (startDate || endDate) {
    saleWhere.saleDate = {};
    if (startDate) saleWhere.saleDate.gte = new Date(startDate);
    if (endDate) saleWhere.saleDate.lte = new Date(endDate);
  }

  if (storeLocationId) {
    saleWhere.storeLocationId = storeLocationId;
  } else if (['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) && req.user!.defaultLocation) {
    saleWhere.storeLocationId = req.user!.defaultLocation;
  }

  where.sale = saleWhere;

  const topProducts = await prisma.saleItem.groupBy({
    by: ['productId'],
    where,
    _sum: {
      quantity: true,
      lineTotal: true,
    },
    _count: {
      id: true,
    },
    orderBy: {
      _sum: {
        lineTotal: 'desc',
      },
    },
    take: Number(limit),
  });

  // Get product details
  const productIds = topProducts.map(item => item.productId);
  const products = await prisma.finishedProduct.findMany({
    where: { id: { in: productIds } },
    select: {
      id: true,
      productName: true,
      sku: true,
    },
  });

  // Combine data
  const result = topProducts.map(item => {
    const product = products.find(p => p.id === item.productId);
    return {
      productId: item.productId,
      productName: product?.productName || 'Unknown Product',
      sku: product?.sku || 'N/A',
      totalQuantity: item._sum.quantity || 0,
      totalRevenue: item._sum.lineTotal || 0,
      numberOfSales: item._count.id,
    };
  });

  res.json({
    success: true,
    data: { topProducts: result },
  });
}));

export default router;