import express from 'express';
import { prisma } from '../index';
import { authenticate, authorize } from '../middleware/auth';
import { asyncHandler } from '../middleware/errorHandler';

const router = express.Router();

// Quick product lookup by barcode/SKU
router.get('/product/lookup/:identifier', authenticate, asyncHandler(async (req, res) => {
  const { identifier } = req.params;

  const products = await prisma.finishedProduct.findMany({
    where: {
      OR: [
        { sku: { contains: identifier, mode: 'insensitive' } },
        { productName: { contains: identifier, mode: 'insensitive' } },
      ],
    },
    include: {
      inventory: {
        where: {
          quantity: { gt: 0 },
        },
        include: {
          location: {
            select: {
              id: true,
              name: true,
              type: true,
            },
          },
        },
      },
    },
    take: 10,
  });

  res.json({
    success: true,
    data: { products },
  });
}));

// Quick stock check
router.get('/stock-check/:locationId/:productId', authenticate, asyncHandler(async (req, res) => {
  const { locationId, productId } = req.params;

  const inventory = await prisma.inventory.findFirst({
    where: {
      locationId,
      productId,
    },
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
  });

  if (!inventory) {
    return res.json({
      success: true,
      data: {
        available: 0,
        reserved: 0,
        product: null,
        stockStatus: 'NOT_FOUND',
      },
    });
  }

  const available = inventory.quantity - inventory.quantityReserved;
  let stockStatus = 'IN_STOCK';

  if (available <= 0) {
    stockStatus = 'OUT_OF_STOCK';
  } else if (available <= 5) {
    stockStatus = 'LOW_STOCK';
  }

  res.json({
    success: true,
    data: {
      available,
      reserved: inventory.quantityReserved,
      total: inventory.quantity,
      product: inventory.product,
      stockStatus,
      value: available * (inventory.product?.sellingPrice || 0),
    },
  });
}));

// Today's sales summary
router.get('/sales-summary/:locationId', authenticate, asyncHandler(async (req, res) => {
  const { locationId } = req.params;

  const today = new Date();
  const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);

  const [sales, summary] = await Promise.all([
    prisma.sale.findMany({
      where: {
        storeLocationId: locationId,
        saleDate: {
          gte: startOfDay,
          lt: endOfDay,
        },
        status: 'COMPLETED',
      },
      include: {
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
      orderBy: { saleDate: 'desc' },
      take: 50,
    }),
    prisma.sale.aggregate({
      where: {
        storeLocationId: locationId,
        saleDate: {
          gte: startOfDay,
          lt: endOfDay,
        },
        status: 'COMPLETED',
      },
      _count: { id: true },
      _sum: {
        totalAmount: true,
        subtotal: true,
        taxAmount: true,
        discountAmount: true,
      },
    }),
    prisma.saleItem.groupBy({
      by: ['productId'],
      where: {
        sale: {
          storeLocationId: locationId,
          saleDate: {
            gte: startOfDay,
            lt: endOfDay,
          },
        },
      },
      _sum: {
        quantity: true,
        lineTotal: true,
      },
      orderBy: {
        _sum: {
          lineTotal: 'desc',
        },
      },
      take: 10,
    }),
  ]);

  res.json({
    success: true,
    data: {
      sales: sales.slice(0, 20), // Last 20 sales
      summary: {
        totalSales: summary._count.id,
        totalRevenue: summary._sum.totalAmount || 0,
        subtotal: summary._sum.subtotal || 0,
        taxAmount: summary._sum.taxAmount || 0,
        discountAmount: summary._sum.discountAmount || 0,
      },
      topProducts: summary.map((item) => ({
        productId: item.productId,
        totalQuantity: item._sum.quantity || 0,
        totalRevenue: item._sum.lineTotal || 0,
      })),
    },
  });
}));

// Recent activities
router.get('/activities/:locationId', authenticate, asyncHandler(async (req, res) => {
  const { locationId } = req.params;
  const { limit = 10 } = req.query;

  const recentSales = await prisma.sale.findMany({
    where: {
      storeLocationId: locationId,
      status: 'COMPLETED',
    },
    include: {
      customer: {
        select: {
          id: true,
          name: true,
          contactPerson: true,
        },
      },
    },
    orderBy: { saleDate: 'desc' },
    take: Number(limit),
  });

  const recentTransfers = await prisma.stockTransfer.findMany({
    where: {
      OR: [
        { fromLocationId: locationId },
        { toLocationId: locationId },
      ],
      status: 'COMPLETED',
    },
    include: {
      fromLocation: {
        select: {
          id: true,
          name: true,
        },
      },
      toLocation: {
        select: {
          id: true,
          name: true,
        },
      },
      product: {
        select: {
          id: true,
          productName: true,
          sku: true,
        },
      },
    },
    orderBy: { completedAt: 'desc' },
    take: Number(limit),
  });

  res.json({
    success: true,
    data: {
      recentSales,
      recentTransfers,
    },
  });
}));

export default router;