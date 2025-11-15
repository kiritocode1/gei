import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize, AuthRequest } from '../middleware/auth';
import { validateQuery } from '../middleware/validation';
import { asyncHandler, createError } from './middleware/errorHandler';
import Joi from 'joi';

const router = express.Router();

// Apply authentication to all report routes
router.use(authenticate);

// Common query schemas
const dateRangeSchema = Joi.object({
  startDate: Joi.date().iso().optional(),
  endDate: Joi.date().iso().optional(),
  locationId: Joi.string().uuid().optional(),
});

// Production Reports

// Get production dashboard summary
router.get('/production/dashboard', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { startDate, endDate, locationId } = req.query as any;

  const where: any = {};
  if (locationId) where.locationId = locationId;

  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const [
    totalOrders,
    ordersByStatus,
    tasksByStatus,
    stagePerformance,
    workerProductivity,
  ] = await Promise.all([
    // Total orders in production
    prisma.customOrder.count({
      where: { status: 'IN_PRODUCTION' },
    }),
    // Orders by status
    prisma.customOrder.groupBy({
      by: ['status'],
      _count: true,
    }),
    // Production tasks by status
    prisma.orderProductionTracking.groupBy({
      by: ['status'],
      where,
      _count: true,
    }),
    // Stage performance (average completion time)
    prisma.orderProductionTracking.groupBy({
      by: ['productionStageId'],
      where: {
        ...where,
        status: 'COMPLETED',
        actualDurationMinutes: { not: null },
      },
      _avg: { actualDurationMinutes: true },
      _count: true,
    }),
    // Worker productivity
    prisma.orderProductionTracking.groupBy({
      by: ['assignedWorkerId'],
      where: {
        ...where,
        assignedWorkerId: { not: null },
        status: 'COMPLETED',
      },
      _avg: { actualDurationMinutes: true },
      _count: true,
    }),
  ]);

  // Get stage details
  const stageIds = stagePerformance.map(sp => sp.productionStageId);
  const stages = await prisma.productionStage.findMany({
    where: { id: { in: stageIds } },
    select: { id: true, name: true, estimatedDurationHours: true },
  });

  // Get worker details
  const workerIds = workerProductivity.map(wp => wp.assignedWorkerId);
  const workers = await prisma.user.findMany({
    where: { id: { in: workerIds } },
    select: { id: true, firstName: true, lastName: true },
  });

  // Enrich data
  const enrichedStagePerformance = stagePerformance.map(sp => ({
    ...sp,
    stage: stages.find(s => s.id === sp.productionStageId),
    efficiency: sp._avg.actualDurationMinutes
      ? (stages.find(s => s.id === sp.productionStageId)?.estimatedDurationHours || 1) * 60 / sp._avg.actualDurationMinutes * 100
      : 0,
  }));

  const enrichedWorkerProductivity = workerProductivity.map(wp => ({
    ...wp,
    worker: workers.find(w => w.id === wp.assignedWorkerId),
  }));

  res.json({
    success: true,
    data: {
      summary: {
        totalOrdersInProduction: totalOrders,
        ordersByStatus,
        tasksByStatus,
      },
      stagePerformance: enrichedStagePerformance,
      workerProductivity: enrichedWorkerProductivity,
    },
  });
}));

// Get order lifecycle report
router.get('/production/order-lifecycle', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { startDate, endDate } = req.query as any;

  const where: any = {};
  if (startDate || endDate) {
    where.createdAt = {};
    if (startDate) where.createdAt.gte = new Date(startDate);
    if (endDate) where.createdAt.lte = new Date(endDate);
  }

  const orders = await prisma.customOrder.findMany({
    where,
    include: {
      productionTracking: {
        include: {
          productionStage: {
            select: { id: true, name: true, sequenceOrder: true },
          },
        },
        orderBy: { createdAt: 'asc' },
      },
      orderTaker: {
        select: { firstName: true, lastName: true },
      },
    },
    orderBy: { createdAt: 'desc' },
  });

  const orderLifecycle = orders.map(order => {
    const totalStages = order.productionTracking.length;
    const completedStages = order.productionTracking.filter(t => t.status === 'COMPLETED').length;
    const inProgressStages = order.productionTracking.filter(t => t.status === 'IN_PROGRESS').length;
    const totalTime = order.productionTracking.reduce((sum, t) => sum + (t.actualDurationMinutes || 0), 0);

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      title: order.title,
      vendor: order.vendorId, // This would be populated with actual vendor data
      status: order.status,
      createdDate: order.createdAt,
      targetDate: order.targetDate,
      completedDate: order.productionTracking.find(t => t.status === 'COMPLETED')?.completedAt,
      orderTaker: order.orderTaker,
      progress: {
        totalStages,
        completedStages,
        inProgressStages,
        completionPercentage: totalStages > 0 ? (completedStages / totalStages) * 100 : 0,
      },
      timing: {
        totalProductionTime: totalTime,
        averageTimePerStage: totalStages > 0 ? totalTime / totalStages : 0,
        onTimeDelivery: order.targetDate ? new Date() <= order.targetDate : null,
      },
    };
  });

  res.json({
    success: true,
    data: { orderLifecycle },
  });
}));

// Sales Reports

// Get sales performance report
router.get('/sales/performance', authenticate, asyncHandler(async (req: AuthRequest, res) => {
  const { startDate, endDate, storeLocationId, groupBy = 'day' } = req.query as any;

  const where: any = { status: 'COMPLETED' };

  if (startDate || endDate) {
    where.saleDate = {};
    if (startDate) where.saleDate.gte = new Date(startDate);
    if (endDate) where.saleDate.lte = new Date(endDate);
  }

  if (storeLocationId) {
    where.storeLocationId = storeLocationId;
  } else if (['STORE_MANAGER', 'STORE_CASHIER'].includes(req.user!.role) && req.user!.defaultLocation) {
    where.storeLocationId = req.user!.defaultLocation;
  }

  // Get sales summary
  const salesSummary = await prisma.sale.groupBy({
    by: [groupBy === 'month' ? '_count' : 'saleDate'], // Simplified for this example
    where,
    _count: { id: true },
    _sum: {
      subtotal: true,
      taxAmount: true,
      discountAmount: true,
      totalAmount: true,
    },
  });

  // Get top products
  const topProducts = await prisma.saleItem.groupBy({
    by: ['productId'],
    where: { sale: where },
    _sum: {
      quantity: true,
      lineTotal: true,
    },
    _count: { id: true },
    orderBy: { _sum: { lineTotal: 'desc' } },
    take: 10,
  });

  // Get product details
  const productIds = topProducts.map(p => p.productId);
  const products = await prisma.finishedProduct.findMany({
    where: { id: { in: productIds } },
    select: { id: true, productName: true, sku: true },
  });

  // Get payment method breakdown
  const paymentBreakdown = await prisma.sale.groupBy({
    by: ['paymentMethod'],
    where,
    _count: { id: true },
    _sum: { totalAmount: true },
  });

  const enrichedTopProducts = topProducts.map(product => ({
    ...product,
    product: products.find(p => p.id === product.productId),
  }));

  res.json({
    success: true,
    data: {
      salesSummary,
      topProducts: enrichedTopProducts,
      paymentBreakdown,
    },
  });
}));

// Get inventory reports
router.get('/inventory/valuation', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'STORE_MANAGER'), asyncHandler(async (req: AuthRequest, res) => {
  const { locationId, lowStock = 'false' } = req.query as any;

  const where: any = {};
  if (locationId) {
    where.locationId = locationId;
  } else if (req.user!.role === 'STORE_MANAGER' && req.user!.defaultLocation) {
    where.locationId = req.user!.defaultLocation;
  }

  if (lowStock === 'true') {
    where.quantity = { lte: 5 }; // Simple low stock threshold
  }

  const inventory = await prisma.inventory.findMany({
    where,
    include: {
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
          unitCost: true,
          sellingPrice: true,
        },
      },
      location: {
        select: { id: true, name: true, type: true },
      },
    },
  });

  // Calculate valuation
  const valuation = inventory.reduce(
    (acc, item) => ({
      totalValue: acc.totalValue + item.quantity * Number(item.product.unitCost),
      totalRetailValue: acc.totalRetailValue + item.quantity * Number(item.product.sellingPrice),
      totalItems: acc.totalItems + item.quantity,
      potentialProfit: acc.potentialProfit + item.quantity * (Number(item.product.sellingPrice) - Number(item.product.unitCost)),
    }),
    { totalValue: 0, totalRetailValue: 0, totalItems: 0, potentialProfit: 0 }
  );

  // Group by location
  const byLocation = inventory.reduce((acc, item) => {
    const locationId = item.locationId;
    if (!acc[locationId]) {
      acc[locationId] = {
        location: item.location,
        totalValue: 0,
        totalItems: 0,
        itemCount: 0,
      };
    }
    acc[locationId].totalValue += item.quantity * Number(item.product.unitCost);
    acc[locationId].totalItems += item.quantity;
    acc[locationId].itemCount += 1;
    return acc;
  }, {} as any);

  res.json({
    success: true,
    data: {
      summary: valuation,
      byLocation: Object.values(byLocation),
      details: inventory,
    },
  });
}));

// Get material consumption report
router.get('/materials/consumption', authorize('SUPER_ADMIN', 'WAREHOUSE_MANAGER', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { startDate, endDate, materialId } = req.query as any;

  const where: any = {};
  if (materialId) where.materialId = materialId;

  if (startDate || endDate) {
    where.consumptionDate = {};
    if (startDate) where.consumptionDate.gte = new Date(startDate);
    if (endDate) where.consumptionDate.lte = new Date(endDate);
  }

  const consumption = await prisma.materialConsumption.findMany({
    where,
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
    orderBy: { consumptionDate: 'desc' },
  });

  // Material usage summary
  const materialUsage = await prisma.materialConsumption.groupBy({
    by: ['materialId'],
    where,
    _sum: {
      quantityActual: true,
      totalCost: true,
    },
    _count: { id: true },
    orderBy: { _sum: { totalCost: 'desc' } },
  });

  const materialIds = materialUsage.map(mu => mu.materialId);
  const materials = await prisma.material.findMany({
    where: { id: { in: materialIds } },
    select: { id: true, name: true, code: true, unitOfMeasure: true },
  });

  const enrichedMaterialUsage = materialUsage.map(usage => ({
    ...usage,
    material: materials.find(m => m.id === usage.materialId),
  }));

  res.json({
    success: true,
    data: {
      consumption,
      materialUsage: enrichedMaterialUsage,
    },
  });
}));

// Financial Reports

// Get revenue and cost analysis
router.get('/financial/analysis', authorize('SUPER_ADMIN', 'PRODUCTION_ADMIN'), asyncHandler(async (req: AuthRequest, res) => {
  const { startDate, endDate, groupBy = 'month' } = req.query as any;

  const dateWhere: any = {};
  if (startDate || endDate) {
    if (startDate) dateWhere.gte = new Date(startDate);
    if (endDate) dateWhere.lte = new Date(endDate);
  }

  // Revenue from sales
  const salesRevenue = await prisma.sale.groupBy({
    by: ['saleDate'],
    where: { status: 'COMPLETED', ...dateWhere },
    _sum: {
      subtotal: true,
      taxAmount: true,
      totalAmount: true,
    },
    _count: { id: true },
  });

  // Material costs
  const materialCosts = await prisma.materialConsumption.groupBy({
    by: ['consumptionDate'],
    where: dateWhere,
    _sum: {
      totalCost: true,
      quantityActual: true,
    },
  });

  // Labor costs (simplified - would need actual implementation)
  const laborCosts = await prisma.orderProductionTracking.groupBy({
    by: ['createdAt'],
    where: {
      status: 'COMPLETED',
      actualDurationMinutes: { not: null },
      ...(startDate && { createdAt: { gte: new Date(startDate) } }),
      ...(endDate && { createdAt: { lte: new Date(endDate) } }),
    },
    _sum: { actualDurationMinutes: true },
  });

  // Calculate profit margins
  const totalRevenue = salesRevenue.reduce((sum, s) => sum + Number(s._sum.totalAmount || 0), 0);
  const totalMaterialCost = materialCosts.reduce((sum, m) => sum + Number(m._sum.totalCost || 0), 0);
  const estimatedLaborCost = laborCosts.reduce((sum, l) => sum + (Number(l._sum.actualDurationMinutes || 0) * 0.5), 0); // $0.50/min estimate
  const totalCosts = totalMaterialCost + estimatedLaborCost;
  const profit = totalRevenue - totalCosts;
  const profitMargin = totalRevenue > 0 ? (profit / totalRevenue) * 100 : 0;

  res.json({
    success: true,
    data: {
      summary: {
        totalRevenue,
        totalCosts,
        totalMaterialCost,
        estimatedLaborCost,
        profit,
        profitMargin,
      },
      breakdown: {
        salesRevenue,
        materialCosts,
        laborCosts,
      },
    },
  });
}));

export default router;