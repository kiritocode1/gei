import express from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';
import { authenticate, AuthRequest } from '../middleware/auth';
import { validate, commonSchemas } from '../middleware/validation';
import { authRateLimiter } from '../middleware/rateLimiter';
import { createError, asyncHandler } from '../middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Validation schemas
const registerSchema = Joi.object({
  email: commonSchemas.email,
  password: commonSchemas.password,
  firstName: commonSchemas.name,
  lastName: commonSchemas.name,
  phone: commonSchemas.phone,
  role: Joi.string().valid('STORE_MANAGER', 'STORE_CASHIER').default('STORE_CASHIER'),
  defaultLocation: commonSchemas.uuid.optional(),
});

const loginSchema = Joi.object({
  email: commonSchemas.email,
  password: Joi.string().required(),
});

const changePasswordSchema = Joi.object({
  currentPassword: Joi.string().required(),
  newPassword: commonSchemas.password,
});

// Generate JWT token
const generateToken = (user: any) => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw createError('JWT secret not configured', 500);
  }

  return jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    jwtSecret,
    { expiresIn: '24h' }
  );
};

// Register new user
router.post('/register', authRateLimiter, validate(registerSchema), asyncHandler(async (req, res) => {
  const { email, password, firstName, lastName, phone, role, defaultLocation } = req.body;

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({
    where: { email },
  });

  if (existingUser) {
    throw createError('User with this email already exists', 409);
  }

  // Hash password
  const saltRounds = 12;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  // Create user
  const user = await prisma.user.create({
    data: {
      email,
      password: hashedPassword,
      firstName,
      lastName,
      phone,
      role,
      defaultLocation,
    },
    select: {
      id: true,
      email: true,
      firstName: true,
      lastName: true,
      role: true,
      defaultLocation: true,
      isActive: true,
      createdAt: true,
    },
  });

  const token = generateToken(user);

  res.status(201).json({
    success: true,
    message: 'User registered successfully',
    data: {
      user,
      token,
    },
  });
}));

// Login user
router.post('/login', authRateLimiter, validate(loginSchema), asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Find user with password
  const user = await prisma.user.findUnique({
    where: { email },
  });

  if (!user) {
    throw createError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw createError('Account is deactivated', 401);
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password);
  if (!isPasswordValid) {
    throw createError('Invalid email or password', 401);
  }

  // Update last login
  await prisma.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date() },
  });

  // Generate token
  const token = generateToken(user);

  // Return user without password
  const userResponse = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    defaultLocation: user.defaultLocation,
    isActive: user.isActive,
    lastLoginAt: user.lastLoginAt,
  };

  res.json({
    success: true,
    message: 'Login successful',
    data: {
      user: userResponse,
      token,
    },
  });
}));

// Get current user profile
router.get('/me', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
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

  res.json({
    success: true,
    data: { user },
  });
}));

// Change password
router.put('/change-password', authenticate, validate(changePasswordSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
  });

  if (!user) {
    throw createError('User not found', 404);
  }

  // Verify current password
  const isCurrentPasswordValid = await bcrypt.compare(currentPassword, user.password);
  if (!isCurrentPasswordValid) {
    throw createError('Current password is incorrect', 400);
  }

  // Hash new password
  const saltRounds = 12;
  const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

  // Update password
  await prisma.user.update({
    where: { id: req.user!.id },
    data: { password: hashedNewPassword },
  });

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
}));

// Refresh token
router.post('/refresh', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const user = await prisma.user.findUnique({
    where: { id: req.user!.id },
    select: {
      id: true,
      email: true,
      role: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    throw createError('User not found or inactive', 401);
  }

  const token = generateToken(user);

  res.json({
    success: true,
    data: { token },
  });
}));

// Logout (client-side token removal, server-side could implement blacklist if needed)
router.post('/logout', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  // In a real implementation, you might want to:
  // 1. Add the token to a blacklist in Redis
  // 2. Log the logout event
  // 3. Clear any server-side sessions

  res.json({
    success: true,
    message: 'Logout successful',
  });
}));

export default router;