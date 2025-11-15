import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all production routes
router.use(authenticate);

// Validation schemas
const createProductionStageSchema = Joi.object({
  name: commonSchemas.name,
  description: Joi.string().max(500).optional(),
  sequenceOrder: Joi.number().integer().min(1).required(),
  estimatedDurationHours: Joi.number().precision(2).min(0.1).required(),
  checklistItems: Joi.array().items(Joi.string().max(200)).required(),
  requiredSkills: Joi.array().items(Joi.string().max(50)).required(),
});

const updateProductionStageSchema = Joi.object({
  name: commonSchemas.name.optional(),
  description: Joi.string().max(500).optional(),
  sequenceOrder: Joi.number().integer().min(1).optional(),
  estimatedDurationHours: Joi.number().precision(2).min(0.1).optional(),
  checklistItems: Joi.array().items(Joi.string().max(200)).optional(),
  requiredSkills: Joi.array().items(Joi.string().max(50)).optional(),
  isActive: Joi.boolean().optional(),
});

const assignTaskSchema = Joi.object({
  locationId: commonSchemas.uuid.required(),
  assignedWorkerId: commonSchemas.uuid.optional(),
  notes: Joi.string().max(1000).optional(),
});

const updateTaskSchema = Joi.object({
  status: Joi.string().valid('PENDING', 'IN_PROGRESS', 'COMPLETED', 'ON_HOLD').optional(),
  checklistCompletion: Joi.object().optional(),
  notes: Joi.string().max(1000).optional(),
  startTime: Joi.date().iso().optional(),
  endTime: Joi.date().iso().optional(),
});

const productionQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  status: Joi.string().optional(),
  locationId: commonSchemas.uuid.optional(),
  assignedWorkerId: commonSchemas.uuid.optional(),
  orderId: commonSchemas.uuid.optional(),
  productionStageId: commonSchemas.uuid.optional(),
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
});

// PRODUCTION STAGES MANAGEMENT

// Get all production stages
router.get('/stages', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const stages = await prisma.productionStage.findMany({
    where: { isActive: true },
    orderBy: { sequenceOrder: 'asc' },
    include: {
      laborRates: {
        where: { isActive: true },
        orderBy: { effectiveDate: 'desc' },
      },
    },
  });

  res.json({
    success: true,
    data: { stages },
  });
}));

// Create production stage
router.post('/stages', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(createProductionStageSchema), asyncHandler(async (req: AuthRequest, res) => {
  const stageData = req.body;

  const stage = await prisma.productionStage.create({
    data: stageData,
  });

  res.status(201).json({
    success: true,
    message: 'Production stage created successfully',
    data: { stage },
  });
}));

// Update production stage
router.put('/stages/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(updateProductionStageSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const stage = await prisma.productionStage.update({
    where: { id },
    data: updateData,
  });

  res.json({
    success: true,
    message: 'Production stage updated successfully',
    data: { stage },
  });
}));

// Delete production stage (soft delete)
router.delete('/stages/:id', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  // Check if stage has active tasks
  const activeTasks = await prisma.orderProductionTracking.count({
    where: {
      productionStageId: id,
      status: { in: ['PENDING', 'IN_PROGRESS'] },
    },
  });

  if (activeTasks > 0) {
    throw createError('Cannot delete stage with active tasks', 400);
  }

  await prisma.productionStage.update({
    where: { id },
    data: { isActive: false },
  });

  res.json({
    success: true,
    message: 'Production stage deactivated successfully',
  });
}));

// PRODUCTION TASKS MANAGEMENT

// Get production tasks
router.get('/tasks', authenticate, validateQuery(productionQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'createdAt',
    sortOrder,
    status,
    locationId,
    assignedWorkerId,
    orderId,
    productionStageId,
    startDate,
    endDate,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (status) where.status = status;
  if (locationId) where.locationId = locationId;
  if (assignedWorkerId) where.assignedWorkerId = assignedWorkerId;
  if (orderId) where.orderId = orderId;
  if (productionStageId) where.productionStageId = productionStageId;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  // Role-based filtering
  if (req.user!.role === 'PRODUCTION_WORKER') {
    where.assignedWorkerId = req.user!.id;
  }

  const skip = (page - 1) * limit;

  const [tasks, total] = await Promise.all([
    prisma.orderProductionTracking.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            title: true,
          },
        },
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
    }),
    prisma.orderProductionTracking.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      tasks,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get production task by ID
router.get('/tasks/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const task = await prisma.orderProductionTracking.findUnique({
    where: { id },
    include: {
      order: {
        include: {
          vendor: {
            select: {
              id: true,
              name: true,
              contactPerson: true,
            },
          },
        },
      },
      productionStage: {
        include: {
          laborRates: {
            where: { isActive: true },
          },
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
          phone: true,
        },
      },
    },
  });

  if (!task) {
    throw createError('Task not found', 404);
  }

  // Production workers can only see their assigned tasks
  if (req.user!.role === 'PRODUCTION_WORKER' && task.assignedWorkerId !== req.user!.id) {
    throw createError('Access denied', 403);
  }

  res.json({
    success: true,
    data: { task },
  });
}));

// Create production task (when order is assigned to production)
router.post('/tasks', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { orderId, locationId, notes } = req.body;

  // Verify order is approved and not yet in production
  const order = await prisma.customOrder.findUnique({
    where: { id: orderId },
  });

  if (!order || order.status !== 'APPROVED') {
    throw createError('Order must be approved before production assignment', 400);
  }

  // Get all production stages
  const productionStages = await prisma.productionStage.findMany({
    where: { isActive: true },
    orderBy: { sequenceOrder: 'asc' },
  });

  // Create tasks for each production stage
  const tasks = await prisma.$transaction(
    productionStages.map(stage =>
      prisma.orderProductionTracking.create({
        data: {
          orderId,
          productionStageId: stage.id,
          locationId,
          status: 'PENDING',
          notes,
        },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              title: true,
            },
          },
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
        },
      })
    )
  );

  // Update order status
  await prisma.customOrder.update({
    where: { id: orderId },
    data: { status: 'IN_PRODUCTION' },
  });

  res.status(201).json({
    success: true,
    message: 'Production tasks created successfully',
    data: { tasks },
  });
}));

// Assign task to worker
router.put('/tasks/:id/assign', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), validate(assignTaskSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { locationId, assignedWorkerId, notes } = req.body;

  const task = await prisma.orderProductionTracking.update({
    where: { id },
    data: {
      locationId,
      assignedWorkerId,
      notes,
    },
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          title: true,
        },
      },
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
  });

  res.json({
    success: true,
    message: 'Task assigned successfully',
    data: { task },
  });
}));

// Update task status and progress
router.put('/tasks/:id', authenticate, validate(updateTaskSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  // Get current task
  const currentTask = await prisma.orderProductionTracking.findUnique({
    where: { id },
  });

  if (!currentTask) {
    throw createError('Task not found', 404);
  }

  // Check permissions
  if (
    req.user!.role === 'PRODUCTION_WORKER' &&
    currentTask.assignedWorkerId !== req.user!.id
  ) {
    throw createError('Access denied', 403);
  }

  // Calculate duration if completing task
  if (updateData.status === 'COMPLETED' && !currentTask.endTime) {
    const endTime = new Date();
    const startTime = currentTask.startTime || new Date();
    const duration = Math.round((endTime.getTime() - startTime.getTime()) / (1000 * 60)); // minutes

    updateData.endTime = endTime;
    updateData.completedAt = endTime;
    updateData.actualDurationMinutes = duration;
  }

  // Set start time if starting task
  if (updateData.status === 'IN_PROGRESS' && !currentTask.startTime) {
    updateData.startTime = new Date();
  }

  const task = await prisma.orderProductionTracking.update({
    where: { id },
    data: updateData,
    include: {
      order: {
        select: {
          id: true,
          orderNumber: true,
          title: true,
        },
      },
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
  });

  // Check if all stages are completed and update order status
  if (task.status === 'COMPLETED') {
    const allTasks = await prisma.orderProductionTracking.findMany({
      where: { orderId: task.orderId },
    });

    const allCompleted = allTasks.every(t => t.status === 'COMPLETED');

    if (allCompleted) {
      await prisma.customOrder.update({
        where: { id: task.orderId },
        data: { status: 'COMPLETED' },
      });
    }
  }

  res.json({
    success: true,
    message: 'Task updated successfully',
    data: { task },
  });
}));

// Get production dashboard data
router.get('/dashboard', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const {
    locationId,
    startDate,
    endDate,
  } = req.query as any;

  const where: any = {};
  if (locationId) where.locationId = locationId;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const [
    totalTasks,
    pendingTasks,
    inProgressTasks,
    completedTasks,
    onHoldTasks,
    overdueTasks,
  ] = await Promise.all([
    prisma.orderProductionTracking.count({ where }),
    prisma.orderProductionTracking.count({ where: { ...where, status: 'PENDING' } }),
    prisma.orderProductionTracking.count({ where: { ...where, status: 'IN_PROGRESS' } }),
    prisma.orderProductionTracking.count({ where: { ...where, status: 'COMPLETED' } }),
    prisma.orderProductionTracking.count({ where: { ...where, status: 'ON_HOLD' } }),
    prisma.orderProductionTracking.count({
      where: {
        ...where,
        status: { in: ['PENDING', 'IN_PROGRESS'] },
        order: {
          targetDate: {
            lt: new Date(),
          },
        },
      },
    }),
  ]);

  // Get average completion time by stage
  const stagePerformance = await prisma.orderProductionTracking.groupBy({
    by: ['productionStageId'],
    where: {
      ...where,
      status: 'COMPLETED',
      actualDurationMinutes: { not: null },
    },
    _avg: {
      actualDurationMinutes: true,
    },
    _count: true,
  });

  // Get worker productivity
  const workerProductivity = await prisma.orderProductionTracking.groupBy({
    by: ['assignedWorkerId'],
    where: {
      ...where,
      assignedWorkerId: { not: null },
      status: 'COMPLETED',
    },
    _avg: {
      actualDurationMinutes: true,
    },
    _count: true,
  });

  res.json({
    success: true,
    data: {
      summary: {
        totalTasks,
        pendingTasks,
        inProgressTasks,
        completedTasks,
        onHoldTasks,
        overdueTasks,
      },
      stagePerformance,
      workerProductivity,
    },
  });
}));

export default router;