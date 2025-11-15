import rateLimit from 'express-rate-limit';
import { Request, Response } from 'express';

// General rate limiting
export const rateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    success: false,
    error: 'Too many requests from this IP, please try again later.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Auth rate limiting (stricter for login attempts)
export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 auth requests per windowMs
  message: {
    success: false,
    error: 'Too many authentication attempts, please try again later.',
  },
  skipSuccessfulRequests: true,
});

// API rate limiting for different user roles
const createRoleBasedLimiter = (maxRequests: number) => {
  return rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: maxRequests,
    keyGenerator: (req: Request) => {
      const user = (req as any).user;
      return user?.id || req.ip;
    },
    message: {
      success: false,
      error: 'Rate limit exceeded for this account.',
    },
  });
};

export const adminRateLimiter = createRoleBasedLimiter(200);
export const productionRateLimiter = createRoleBasedLimiter(150);
export const storeRateLimiter = createRoleBasedLimiter(100);
export const cashierRateLimiter = createRoleBasedLimiter(50);