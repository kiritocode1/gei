import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { prisma } from '../index';
import { createError } from './errorHandler';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email: string;
    role: string;
    defaultLocation?: string;
  };
}

export const authenticate = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
) => {
  try {
    const token = req.header('Authorization')?.replace('Bearer ', '');

    if (!token) {
      throw createError('Access denied. No token provided.', 401);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      throw createError('JWT secret not configured', 500);
    }

    const decoded = jwt.verify(token, jwtSecret) as any;

    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: {
        id: true,
        email: true,
        role: true,
        defaultLocation: true,
        isActive: true,
      },
    });

    if (!user || !user.isActive) {
      throw createError('Invalid token or user not found', 401);
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) {
      next(createError('Invalid token', 401));
    } else {
      next(error);
    }
  }
};

export const authorize = (...roles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(createError('Authentication required', 401));
    }

    if (!roles.includes(req.user.role)) {
      return next(createError('Insufficient permissions', 403));
    }

    next();
  };
};

// Location-based authorization
export const authorizeLocation = (req: AuthRequest, res: Response, next: NextFunction) => {
  if (!req.user) {
    return next(createError('Authentication required', 401));
  }

  // Super admins can access all locations
  if (req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  // Store managers and cashiers can only access their assigned location
  if (['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user.role)) {
    if (!req.user.defaultLocation) {
      return next(createError('No location assigned to user', 403));
    }

    const requestedLocationId = req.params.locationId || req.body.locationId;
    if (requestedLocationId && requestedLocationId !== req.user.defaultLocation) {
      return next(createError('Access denied: Can only access assigned location', 403));
    }
  }

  next();
};