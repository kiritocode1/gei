import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all location routes
router.use(authenticate);

// Validation schemas
const createLocationSchema = Joi.object({
  name: commonSchemas.name,
  type: Joi.string().valid('PRODUCTION', 'WAREHOUSE', 'STORE').required(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().required(),
  }).required(),
  phone: commonSchemas.phone,
  email: Joi.string().email().optional(),
  managerId: commonSchemas.uuid.optional(),
});

const updateLocationSchema = Joi.object({
  name: commonSchemas.name.optional(),
  type: Joi.string().valid('PRODUCTION', 'WAREHOUSE', 'STORE').optional(),
  address: Joi.object({
    street: Joi.string().required(),
    city: Joi.string().required(),
    state: Joi.string().required(),
    zip: Joi.string().required(),
    country: Joi.string().required(),
  }).optional(),
  phone: commonSchemas.phone.optional(),
  email: Joi.string().email().allow(null).optional(),
  managerId: commonSchemas.uuid.allow(null).optional(),
  isActive: Joi.boolean().optional(),
});

const locationQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  type: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  managerId: commonSchemas.uuid.optional(),
  search: Joi.string().max(100).optional(),
});

// Get all locations
router.get('/', authenticate, validateQuery(locationQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'name',
    sortOrder,
    type,
    isActive,
    managerId,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (type) where.type = type;
  if (isActive !== undefined) where.isActive = isActive;
  if (managerId) where.managerId = managerId;
  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { phone: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  // Store managers can only see their location
  if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation) {
    where.id = req.user!.defaultLocation;
  }

  const skip = (page - 1) * limit;

  const [locations, total] = await Promise.all([
    prisma.location.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        manager: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    }),
    prisma.location.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      locations,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get location by ID
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Store managers can only access their location
  if (
    req.user!.role === 'STORE_MANAGER' &&
    req.user!.defaultLocation &&
    req.user!.defaultLocation !== id
  ) {
    throw createError('Access denied', 403);
  }

  const location = await prisma.location.findUnique({
    where: { id },
    include: {
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          phone: true,
        },
      },
    },
  });

  if (!location) {
    throw createError('Location not found', 404);
  }

  res.json({
    success: true,
    data: { location },
  });
}));

// Create new location (admin only)
router.post('/', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(createLocationSchema), asyncHandler(async (req: AuthRequest, res) => {
  const locationData = req.body;

  const location = await prisma.location.create({
    data: locationData,
    include: {
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Location created successfully',
    data: { location },
  });
}));

// Update location
router.put('/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(updateLocationSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const location = await prisma.location.update({
    where: { id },
    data: updateData,
    include: {
      manager: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Location updated successfully',
    data: { location },
  });
}));

// Delete location (soft delete)
router.delete('/:id', authorize('SUPER_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Check if location has active inventory or production tasks
  const [inventoryCount, activeTasks] = await Promise.all([
    prisma.inventory.count({
      where: { locationId: id, quantity: { gt: 0 } },
    }),
    prisma.orderProductionTracking.count({
      where: { locationId: id, status: { in: ['IN_PROGRESS', 'PENDING'] } },
    }),
  ]);

  if (inventoryCount > 0 || activeTasks > 0) {
    throw createError('Cannot delete location with active inventory or production tasks', 400);
  }

  await prisma.location.update({
    where: { id },
    data: { isActive: false },
  });

  res.json({
    success: true,
    message: 'Location deactivated successfully',
  });
}));

// Get location inventory
router.get('/:id/inventory', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { page = 1, limit = 20, search } = req.query as any;

  // Store managers can only access their location inventory
  if (
    req.user!.role === 'STORE_MANAGER' &&
    req.user!.defaultLocation &&
    req.user!.defaultLocation !== id
  ) {
    throw createError('Access denied', 403);
  }

  const skip = (page - 1) * limit;
  const where: any = { locationId: id };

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

export default router;