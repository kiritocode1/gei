import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validate, validateQuery, commonSchemas } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all material routes
router.use(authenticate);

// Validation schemas
const createMaterialSchema = Joi.object({
  name: commonSchemas.name,
  code: Joi.string().max(50).required(),
  category: Joi.string().max(100).optional(),
  unitOfMeasure: Joi.string().max(20).required(),
  currentStock: Joi.number().precision(3).min(0).default(0),
  minimumStockLevel: Joi.number().precision(3).min(0).default(0),
  unitCost: Joi.number().precision(2).min(0).required(),
  supplierId: commonSchemas.uuid.optional(),
  storageLocation: Joi.string().max(100).optional(),
});

const updateMaterialSchema = Joi.object({
  name: commonSchemas.name.optional(),
  category: Joi.string().max(100).optional(),
  unitOfMeasure: Joi.string().max(20).optional(),
  currentStock: Joi.number().precision(3).min(0).optional(),
  minimumStockLevel: Joi.number().precision(3).min(0).optional(),
  unitCost: Joi.number().precision(2).min(0).optional(),
  supplierId: commonSchemas.uuid.allow(null).optional(),
  storageLocation: Joi.string().max(100).optional(),
  isActive: Joi.boolean().optional(),
});

const bomSchema = Joi.object({
  productType: Joi.string().required(),
  materialId: commonSchemas.uuid.required(),
  quantityRequired: Joi.number().precision(3).min(0.001).required(),
  unitOfMeasure: Joi.string().max(20).required(),
  wastagePercentage: Joi.number().precision(2).min(0).max(100).default(0),
});

const materialQuerySchema = Joi.object({
  ...commonSchemas.pagination,
  category: Joi.string().optional(),
  supplierId: commonSchemas.uuid.optional(),
  isActive: Joi.boolean().optional(),
  lowStock: Joi.boolean().optional(),
  search: Joi.string().max(100).optional(),
});

// Get all materials
router.get('/', authenticate, validateQuery(materialQuerySchema), asyncHandler(async (req: AuthRequest, res) => {
  const {
    page,
    limit,
    sortBy = 'name',
    sortOrder,
    category,
    supplierId,
    isActive,
    lowStock,
    search,
  } = req.query as any;

  // Build where clause
  const where: any = {};

  if (category) where.category = category;
  if (supplierId) where.supplierId = supplierId;
  if (isActive !== undefined) where.isActive = isActive;

  if (lowStock === 'true') {
    where.currentStock = { lte: prisma.material.fields.minimumStockLevel };
  }

  if (search) {
    where.OR = [
      { name: { contains: search, mode: 'insensitive' } },
      { code: { contains: search, mode: 'insensitive' } },
      { category: { contains: search, mode: 'insensitive' } },
    ];
  }

  const skip = (page - 1) * limit;

  const [materials, total] = await Promise.all([
    prisma.material.findMany({
      where,
      skip,
      take: limit,
      orderBy: { [sortBy]: sortOrder },
      include: {
        supplier: {
          select: {
            id: true,
            name: true,
            contactPerson: true,
          },
        },
      },
    }),
    prisma.material.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      materials,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    },
  });
}));

// Get material by ID
router.get('/:id', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;

  const material = await prisma.material.findUnique({
    where: { id },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
          email: true,
        },
      },
      billOfMaterials: {
        where: { isActive: true },
        include: {
          productionStage: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      consumption: {
        take: 10,
        orderBy: { consumptionDate: 'desc' },
        include: {
          order: {
            select: {
              id: true,
              orderNumber: true,
              title: true,
            },
          },
          recorder: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      },
    },
  });

  if (!material) {
    throw createError('Material not found', 404);
  }

  res.json({
    success: true,
    data: { material },
  });
}));

// Create new material
router.post('/', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER'), validate(createMaterialSchema), asyncHandler(async (req: AuthRequest, res) => {
  const materialData = req.body;

  // Check if material code already exists
  const existingMaterial = await prisma.material.findUnique({
    where: { code: materialData.code },
  });

  if (existingMaterial) {
    throw createError('Material with this code already exists', 409);
  }

  const material = await prisma.material.create({
    data: materialData,
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'Material created successfully',
    data: { material },
  });
}));

// Update material
router.put('/:id', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER'), validate(updateMaterialSchema), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const updateData = req.body;

  const material = await prisma.material.update({
    where: { id },
    data: updateData,
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'Material updated successfully',
    data: { material },
  });
}));

// Update material stock
router.put('/:id/stock', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { currentStock, operation = 'set', notes } = req.body;

  const material = await prisma.material.findUnique({
    where: { id },
  });

  if (!material) {
    throw createError('Material not found', 404);
  }

  let newStock: number;

  switch (operation) {
    case 'set':
      newStock = currentStock;
      break;
    case 'add':
      newStock = Number(material.currentStock) + Number(currentStock);
      break;
    case 'subtract':
      newStock = Number(material.currentStock) - Number(currentStock);
      if (newStock < 0) {
        throw createError('Insufficient stock for subtraction operation', 400);
      }
      break;
    default:
      throw createError('Invalid operation. Use set, add, or subtract', 400);
  }

  const updatedMaterial = await prisma.material.update({
    where: { id },
    data: { currentStock: newStock },
  });

  res.json({
    success: true,
    message: 'Material stock updated successfully',
    data: { material: updatedMaterial },
  });
}));

// Get low stock materials
router.get('/low-stock/alerts', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const lowStockMaterials = await prisma.material.findMany({
    where: {
      isActive: true,
      currentStock: { lte: prisma.material.fields.minimumStockLevel },
    },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
          phone: true,
        },
      },
    },
    orderBy: {
      currentStock: 'asc',
    },
  });

  res.json({
    success: true,
    data: { materials: lowStockMaterials },
  });
}));

// BILL OF MATERIALS MANAGEMENT

// Get BOM for a product type
router.get('/bom/:productType', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { productType } = req.params;

  const bom = await prisma.billOfMaterial.findMany({
    where: {
      productType,
      isActive: true,
    },
    include: {
      material: {
        select: {
          id: true,
          name: true,
          code: true,
          unitOfMeasure: true,
          currentStock: true,
          unitCost: true,
        },
      },
      productionStage: {
        select: {
          id: true,
          name: true,
          sequenceOrder: true,
        },
      },
    },
    orderBy: [
      { productionStage: { sequenceOrder: 'asc' } },
      { material: { name: 'asc' } },
    ],
  });

  // Calculate total cost
  const totalCost = bom.reduce((sum, item) => {
    const materialCost = Number(item.material.unitCost) * Number(item.quantityRequired) * (1 + Number(item.wastagePercentage) / 100);
    return sum + materialCost;
  }, 0);

  res.json({
    success: true,
    data: {
      productType,
      bom,
      totalMaterialCost: totalCost,
    },
  });
}));

// Create BOM entry
router.post('/bom', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER'), validate(bomSchema), asyncHandler(async (req: AuthRequest, res) => {
  const bomData = req.body;

  const bom = await prisma.billOfMaterial.create({
    data: bomData,
    include: {
      material: {
        select: {
          id: true,
          name: true,
          code: true,
          unitOfMeasure: true,
          unitCost: true,
        },
      },
      productionStage: {
        select: {
          id: true,
          name: true,
          sequenceOrder: true,
        },
      },
    },
  });

  res.status(201).json({
    success: true,
    message: 'BOM entry created successfully',
    data: { bom },
  });
}));

// Update BOM entry
router.put('/bom/:id', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER'), asyncHandler(async (req: AuthRequest, res) => {
  const { id } = req.params;
  const { quantityRequired, unitOfMeasure, wastagePercentage, isActive } = req.body;

  const bom = await prisma.billOfMaterial.update({
    where: { id },
    data: {
      quantityRequired,
      unitOfMeasure,
      wastagePercentage,
      isActive,
    },
    include: {
      material: {
        select: {
          id: true,
          name: true,
          code: true,
          unitOfMeasure: true,
          unitCost: true,
        },
      },
      productionStage: {
        select: {
          id: true,
          name: true,
          sequenceOrder: true,
        },
      },
    },
  });

  res.json({
    success: true,
    message: 'BOM entry updated successfully',
    data: { bom },
  });
}));

// MATERIAL CONSUMPTION

// Record material consumption for an order
router.post('/consumption', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const {
    orderId,
    materialId,
    quantityPlanned,
    quantityActual,
    unitCost,
    notes,
  } = req.body;

  // Check if sufficient material is available
  const material = await prisma.material.findUnique({
    where: { id: materialId },
  });

  if (!material) {
    throw createError('Material not found', 404);
  }

  if (Number(material.currentStock) < Number(quantityActual)) {
    throw createError('Insufficient material stock', 400);
  }

  const totalCost = Number(quantityActual) * Number(unitCost);

  // Record consumption
  const consumption = await prisma.materialConsumption.create({
    data: {
      orderId,
      materialId,
      quantityPlanned,
      quantityActual,
      unitCost,
      totalCost,
      recordedBy: req.user!.id,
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
      material: {
        select: {
          id: true,
          name: true,
          code: true,
          unitOfMeasure: true,
        },
      },
      recorder: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
        },
      },
    },
  });

  // Update material stock
  await prisma.material.update({
    where: { id: materialId },
    data: {
      currentStock: Number(material.currentStock) - Number(quantityActual),
    },
  });

  res.status(201).json({
    success: true,
    message: 'Material consumption recorded successfully',
    data: { consumption },
  });
}));

// Get material consumption history
router.get('/consumption/history', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const {
    page = 1,
    limit = 20,
    materialId,
    orderId,
    startDate,
    endDate,
  } = req.query as any;

  const where: any = {};
  if (materialId) where.materialId = materialId;
  if (orderId) where.orderId = orderId;

  if (startDate || endDate) {
    where.consumptionDate = {};
    if (startDate) where.consumptionDate.gte = new Date(startDate);
    if (endDate) where.consumptionDate.lte = new Date(endDate);
  }

  const skip = (page - 1) * limit;

  const [consumption, total] = await Promise.all([
    prisma.materialConsumption.findMany({
      where,
      skip,
      take: limit,
      orderBy: { consumptionDate: 'desc' },
      include: {
        order: {
          select: {
            id: true,
            orderNumber: true,
            title: true,
          },
        },
        material: {
          select: {
            id: true,
            name: true,
            code: true,
            unitOfMeasure: true,
          },
        },
        recorder: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    }),
    prisma.materialConsumption.count({ where }),
  ]);

  res.json({
    success: true,
    data: {
      consumption,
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