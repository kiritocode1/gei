import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all inventory routes
router.use(authenticate);

// Validation schemas
const createFinishedProductSchema = Joi.object({
  orderId: commonSchemas.uuid.required(),
  productName: commonSchemas.name,
  sku: Joi.string().max(50).required(),
  quantity: Joi.number().integer().min(1).required(),
  unitCost: Joi.number().precision(2).min(0).required(),
  sellingPrice: Joi.number().precision(2).min(0).required(),
  qualityStatus: Joi.string().valid('PASSED', 'FAILED', 'NEEDS_REWORK').required(),
  images: Joi.array().items(Joi.string().uri()).optional(),
  storageLocation: Joi.string().max(100).optional(),
});

const createStockTransferSchema = Joi.object({
  fromLocationId: commonSchemas.uuid.required(),
  toLocationId: commonSchemas.uuid.required(),
  productId: commonSchemas.uuid.required(),
  quantity: Joi.number().integer().min(1).required(),
  notes: Joi.string().max(1000).optional(),
});

const updateTransferSchema = Joi.object({
  status: Joi.string().valid('PENDING', 'IN_TRANSIT', 'COMPLETED', 'CANCELLED').optional(),
  trackingNumber: Joi.string().max(100).optional(),
  notes: Joi.string().max(1000).optional(),
});

const inventoryQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  locationId: commonSchemas.uuid.optional(),
  productId: commonSchemas.uuid.optional(),
  lowStock: Joi.boolean().optional(),
  search: Joi.string().max(100).optional(),
});

const transferQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  fromLocationId: commonSchemas.uuid.optional(),
  toLocationId: commonSchemas.uuid.optional(),
  status: Joi.string().optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
});

// FINISHED PRODUCTS MANAGEMENT

// Create finished product (when order production is completed)
router.post('/finished-products', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'PRODUCTION_ADMIN'), validate(createFinishedProductSchema), asyncHandler(async (req: AuthRequest, res) => {
  const productData = req.body;

  // Check if SKU already exists
  const existingProduct = await prisma.finishedProduct.findUnique({
    where: { sku: productData.sku },
  });

  if (existingProduct) {
    throw createError('Product with this SKU already exists', 409);
  }

  // Calculate total cost
  const totalCost = Number(productData.unitCost) * productData.quantity;

  const product = await prisma.finishedProduct.create({
    data: {
      ...productData,
      totalCost,
      productionCompletionDate: new Date(),
    },
  });

  // Create inventory entry (defaults to warehouse location)
  // In a real system, you might want to specify the destination location
  const defaultWarehouse = await prisma.location.findFirst({
    where: { type: 'WAREHOUSE', isActive: true },
  });

  if (defaultWarehouse) {
    await prisma.inventory.create({
      data: {
        productId: product.id,
        locationId: defaultWarehouse.id,
        quantity: product.quantity,
        updatedBy: req.user!.id,
      },
    });
  }

  res.status(201).json({
    success: true,
    message: 'Finished product created successfully',
    data: { product },
  });
}));

// Get all inventory across locations
router.get('/', authenticate, validateQuery(inventoryQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'lastUpdated',
    sortOrder,
    locationId,
    productId,
    lowStock,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (locationId) where.locationId = locationId;
  if (productId) where.productId = productId;
  if (lowStock === 'true') {
    where.quantity = { lte: 5 }; // Default low stock threshold
  }

  if (search) {
    where.product = {
      OR: [
        { productName: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  // Store managers can only see their location inventory
  if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation) {
    where.locationId = req.user!.defaultLocation;
  }

  const skip = (page - 1) * limit;

  const [inventory, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        product: {
          select: {
            id: true,
            productName: true,
            sku: true,
            sellingPrice: true,
            images: true,
            qualityStatus: true,
          },
        },
        location: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
      },
    }),
    prisma.inventory.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      inventory,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get inventory by location
router.get('/locations/:locationId', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { locationId } = req.params;
  const { page = 1, limit = 20, search } = req.query as any;

  // Store managers can only access their location
  if (
    req.user!.role === 'STORE_MANAGER' &&
    req.user!.defaultLocation &&
    req.user!.defaultLocation !== locationId
  ) {
    throw createError('Access denied', 403);
  }

  const skip = (page - 1) * limit;
  const where: any = { locationId };

  if (search) {
    where.product = {
      OR: [
        { productName: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
      ],
    };
  }

  const [inventory, total] = await Promise.all([
    prisma.inventory.findMany({
      where,
      skip,
      take: limit,
      include: {
        product: {
          select: {
            id: true,
            productName: true,
            sku: true,
            sellingPrice: true,
            images: true,
            qualityStatus: true,
          },
        },
      },
      orderBy: { lastUpdated: 'desc' },
    }),
    prisma.inventory.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      locationId,
      inventory,
      pagination: {
        page: Number(page),
        limit: Number(limit),
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Reserve inventory (for orders or holds)
router.put('/:id/reserve', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { quantity, reason } = req.body;

  const inventory = await prisma.inventory.findUnique({
    where: { id },
  });

  if (!inventory) {
    throw createError('Inventory item not found', 404);
  }

  const availableQuantity = inventory.quantity - inventory.quantityReserved;
  if (quantity > availableQuantity) {
    throw createError('Insufficient available inventory', 400);
  }

  const updatedInventory = await prisma.inventory.update({
    where: { id },
    data: {
      quantityReserved: inventory.quantityReserved + quantity,
      lastUpdated: new Date(),
      updatedBy: req.user!.id,
    },
    include: {
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
        },
      },
      location: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Inventory reserved successfully',
    data: { inventory: updatedInventory },
  });
}));

// Release reserved inventory
router.put('/:id/release', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { quantity } = req.body;

  const inventory = await prisma.inventory.findUnique({
    where: { id },
  });

  if (!inventory) {
    throw createError('Inventory item not found', 404);
  }

  if (quantity > inventory.quantityReserved) {
    throw createError('Cannot release more than reserved quantity', 400);
  }

  const updatedInventory = await prisma.inventory.update({
    where: { id },
    data: {
      quantityReserved: inventory.quantityReserved - quantity,
      lastUpdated: new Date(),
      updatedBy: req.user!.id,
    },
    include: {
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
        },
      },
      location: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Reservation released successfully',
    data: { inventory: updatedInventory },
  });
}));

// STOCK TRANSFERS

// Create stock transfer
router.post('/transfers', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER'), validate(createStockTransferSchema), asyncHandler(async (req: AuthRequest, res) => {
  const transferData = req.body;

  // Check source inventory availability
  const sourceInventory = await prisma.inventory.findFirst({
    where: {
      locationId: transferData.fromLocationId,
      productId: transferData.productId,
    },
  });

  if (!sourceInventory) {
    throw createError('Source inventory not found', 404);
  }

  const availableQuantity = sourceInventory.quantity - sourceInventory.quantityReserved;
  if (transferData.quantity > availableQuantity) {
    throw createError('Insufficient available inventory for transfer', 400);
  });

  // Store managers can only create transfers from their location
  if (
    req.user!.role === 'STORE_MANAGER' &&
    req.user!.defaultLocation &&
    transferData.fromLocationId !== req.user!.defaultLocation
  ) {
    throw createError('Can only initiate transfers from your assigned location', 403);
  }

  // Reserve the inventory immediately
  await prisma.inventory.update({
    where: { id: sourceInventory.id },
    data: {
      quantityReserved: sourceInventory.quantityReserved + transferData.quantity,
      lastUpdated: new Date(),
      updatedBy: req.user!.id,
    },
  });

  const transfer = await prisma.stockTransfer.create({
    data: {
      ...transferData,
      initiatedBy: req.user!.id,
      status: 'PENDING',
    },
    include: {
      fromLocation: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      toLocation: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
        },
      },
      initiator: {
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
    message: 'Stock transfer created successfully',
    data: { transfer },
  });
}));

// Get stock transfers
router.get('/transfers', authenticate, validateQuery(transferQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    fromLocationId,
    toLocationId,
    status,
    startDate,
    endDate,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (fromLocationId) where.fromLocationId = fromLocationId;
  if (toLocationId) where.toLocationId = toLocationId;
  if (status) where.status = status;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  // Store managers can only see transfers involving their location
  if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation) {
    const locationId = req.user!.defaultLocation;
    where.OR = [
      { fromLocationId: locationId },
      { toLocationId: locationId },
    ];
  }

  const skip = (page - 1) * limit;

  const [transfers, total] = await Promise.all([
    prisma.stockTransfer.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        fromLocation: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
        toLocation: {
          select: {
            id: true,
            name: true,
            type: true,
          },
        },
        product: {
          select: {
            id: true,
            productName: true,
            sku: true,
          },
        },
        initiator: {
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
    prisma.stockTransfer.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      transfers,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Update stock transfer (approve, ship, receive, cancel)
router.put('/transfers/:id', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER'), validate(updateTransferSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { status, trackingNumber, notes } = req.body;

  const transfer = await prisma.stockTransfer.findUnique({
    where: { id },
    include: {
      fromLocation: true,
      toLocation: true,
    },
  });

  if (!transfer) {
    throw createError('Transfer not found', 404);
  }

  // Check permissions based on role and location
  const canUpdate =
    (req.user!.role === 'SUPER_ADMIN') ||
    (req.user!.role === 'WAREHOUSE_MANAGER') ||
    (req.user!.role === 'STORE_MANAGER' &&
     (transfer.fromLocationId === req.user!.defaultLocation ||
      transfer.toLocationId === req.user!.defaultLocation));

  if (!canUpdate) {
    throw createError('Access denied', 403);
  }

  const updateData: any = { status, notes };

  if (trackingNumber) updateData.trackingNumber = trackingNumber;

  // Handle status transitions
  switch (status) {
    case 'IN_TRANSIT':
      updateData.approvedBy = req.user!.id;
      break;
    case 'COMPLETED':
      updateData.receivedBy = req.user!.id;
      // Move inventory from source to destination
      await transferInventory(transfer);
      break;
    case 'CANCELLED':
      // Release reserved inventory
      await cancelTransfer(transfer);
      break;
  }

  const updatedTransfer = await prisma.stockTransfer.update({
    where: { id },
    data: updateData,
    include: {
      fromLocation: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      toLocation: {
        select: {
          id: true,
          name: true,
          type: true,
        },
      },
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
        },
      },
      initiator: {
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
      receiver: {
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
    message: 'Transfer updated successfully',
    data: { transfer: updatedTransfer },
  });
}));

// Helper functions
async function transferInventory(transfer: any) {
  // Get source inventory
  const sourceInventory = await prisma.inventory.findFirst({
    where: {
      locationId: transfer.fromLocationId,
      productId: transfer.productId,
    },
  });

  if (!sourceInventory) {
    throw createError('Source inventory not found', 404);
  }

  // Get or create destination inventory
  let destInventory = await prisma.inventory.findFirst({
    where: {
      locationId: transfer.toLocationId,
      productId: transfer.productId,
    },
  });

  if (!destInventory) {
    destInventory = await prisma.inventory.create({
      data: {
        locationId: transfer.toLocationId,
        productId: transfer.productId,
        quantity: 0,
        quantityReserved: 0,
        updatedBy: transfer.initiatedBy,
      },
    });
  }

  // Update quantities in a transaction
  await prisma.$transaction([
    // Decrease source inventory
    prisma.inventory.update({
      where: { id: sourceInventory.id },
      data: {
        quantity: sourceInventory.quantity - transfer.quantity,
        quantityReserved: sourceInventory.quantityReserved - transfer.quantity,
        lastUpdated: new Date(),
      },
    }),
    // Increase destination inventory
    prisma.inventory.update({
      where: { id: destInventory.id },
      data: {
        quantity: destInventory.quantity + transfer.quantity,
        lastUpdated: new Date(),
        updatedBy: transfer.initiatedBy,
      },
    }),
  ]);
}

async function cancelTransfer(transfer: any) {
  // Release reserved inventory
  const sourceInventory = await prisma.inventory.findFirst({
    where: {
      locationId: transfer.fromLocationId,
      productId: transfer.productId,
    },
  });

  if (sourceInventory) {
    await prisma.inventory.update({
      where: { id: sourceInventory.id },
      data: {
        quantityReserved: sourceInventory.quantityReserved - transfer.quantity,
        lastUpdated: new Date(),
      },
    });
  }
}

export default router;