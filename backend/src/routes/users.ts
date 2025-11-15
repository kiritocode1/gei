import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from '../middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all user routes
router.use(authenticate);

// Validation schemas
const createUserSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
  firstName: commonSchemas.name,
  lastName: commonSchemas.name,
  phone: commonSchemas.phone,
  role: Joi.string().valid('SUPER_ADMIN', 'ORDER_TAKER', 'PRODUCTION_ADMIN', 'PRODUCTION_WORKER', 'WAREHOUSE_MANAGER', 'STORE_MANAGER', 'STORE_CASHIER').required(),
  defaultLocation: commonSchemas.uuid.optional(),
});

const updateUserSchema = Joi.object({
  firstName: commonSchemas.name.optional(),
  lastName: commonSchemas.name.optional(),
  phone: commonSchemas.phone.optional(),
  role: Joi.string().valid('SUPER_ADMIN', 'ORDER_TAKER', 'PRODUCTION_ADMIN', 'PRODUCTION_WORKER', 'WAREHOUSE_MANAGER', 'STORE_MANAGER', 'STORE_CASHIER').optional(),
  defaultLocation: commonSchemas.uuid.allow(null).optional(),
  isActive: Joi.boolean().optional(),
});

const userQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  role: Joi.string().optional(),
  isActive: Joi.boolean().optional(),
  locationId: commonSchemas.uuid.optional(),
  search: Joi.string().max(100).optional(),
});

// Get all users (with filtering and pagination)
router.get('/', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN', 'STORE_MANAGER'), validateQuery(userQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    role,
    isActive,
    locationId,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (role) where.role = role;
  if (isActive !== undefined) where.isActive = isActive;
  if (locationId) where.defaultLocation = locationId;
  if (search) {
    where.OR = [
      { firstName: { contains: search, mode: 'insensitive' } },
      { lastName: { contains: search, mode: 'insensitive' } },
      { email: { contains: search, mode: 'insensitive' } },
    ];
  }

  // Store managers can only see users from their location
  if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation) {
    where.defaultLocation = req.user!.defaultLocation;
  }

  const skip = (page - 1) * limit;

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        phone: true,
        role: true,
        defaultLocation: true,
        isActive: true,
        lastLoginAt: true,
        createdAt: true,
        updatedAt: true,
      },
    }),
    prisma.user.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get user by ID
router.get('/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN', 'STORE_MANAGER'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      defaultLocation: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  if (!user) {
    throw createError('User not found', 404);
  }

  // Store managers can only see users from their location
  if (
    req.user!.role === 'STORE_MANAGER' &&
    req.user!.defaultLocation &&
    user.defaultLocation !== req.user!.defaultLocation
  ) {
    throw createError('Access denied', 403);
  }

  res.json({
    success: true,
    data: { user },
  });
}));

// Create new user (admin only)
router.post('/', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(createUserSchema), asyncHandler(async (req: AuthRequest, res) => {
  const bcrypt = require('bcryptjs');
  const { password, ...userData } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email: userData.email },
  });

  if (existingUser) {
    throw createError('User with this email already exists', 409);
  }

  // Hash password
  const saltRounds = 12;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  const user = await prisma.user.create({
    data: {
      ...userData,
      password: hashedPassword,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      defaultLocation: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.status(201).json({
    success: true,
    message: 'User created successfully',
    data: { user },
  });
}));

// Update user
router.put('/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(updateUserSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const user = await prisma.user.update({
    where: { id },
    data: updateData,
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      phone: true,
      role: true,
      defaultLocation: true,
      isActive: true,
      createdAt: true,
      updatedAt: true,
    },
  });

  res.json({
    success: true,
    message: 'User updated successfully',
    data: { user },
  });
}));

// Delete user (soft delete - deactivate)
router.delete('/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Don't allow deleting self
  if (id === req.user!.id) {
    throw createError('Cannot deactivate your own account', 400);
  }

  await prisma.user.update({
    where: { id },
    data: { isActive: false },
  });

  res.json({
    success: true,
    message: 'User deactivated successfully',
  });
}));

// Reactivate user
router.put('/:id/activate', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  await prisma.user.update({
    where: { id },
    data: { isActive: true },
  });

  res.json({
    success: true,
    message: 'User activated successfully',
  });
}));

export default router;