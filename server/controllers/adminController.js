const Order = require('../models/Order');
const Product = require('../models/Product');
const User = require('../models/User');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const { ORDER_STATUSES } = Order;

/**
 * Rounds numeric currency values to two decimal places.
 */
function roundCurrency(value) {
  return Math.round(((Number(value) || 0) + Number.EPSILON) * 100) / 100;
}

/**
 * Builds an ordered list of the last 7 UTC calendar dates (YYYY-MM-DD) ending today.
 */
function buildLast7DateKeys() {
  const now = new Date();
  const keys = [];
  for (let offset = 6; offset >= 0; offset -= 1) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset));
    keys.push(d.toISOString().slice(0, 10));
  }
  return keys;
}

/**
 * @desc    Get aggregated store metrics for the admin dashboard
 * @route   GET /api/admin/stats
 * @access  Private/Admin
 */
const getAdminStats = asyncHandler(async (req, res) => {
  const dateKeys = buildLast7DateKeys();
  const startDate = new Date(`${dateKeys[0]}T00:00:00.000Z`);

  const [orderAggResult, totalCustomers, totalProducts, lowStockProducts] = await Promise.all([
    Order.aggregate([
      {
        $facet: {
          totals: [
            {
              $group: {
                _id: null,
                totalOrders: { $sum: 1 },
                totalRevenue: {
                  $sum: {
                    $cond: [{ $ne: ['$status', 'cancelled'] }, '$totalPrice', 0],
                  },
                },
              },
            },
          ],
          byStatus: [
            {
              $group: {
                _id: '$status',
                count: { $sum: 1 },
              },
            },
          ],
          revenueLast7Days: [
            {
              $match: {
                status: { $ne: 'cancelled' },
                createdAt: { $gte: startDate },
              },
            },
            {
              $group: {
                _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
                amount: { $sum: '$totalPrice' },
              },
            },
          ],
          topProducts: [
            {
              $match: {
                status: { $ne: 'cancelled' },
              },
            },
            { $unwind: '$items' },
            {
              $group: {
                _id: '$items.product',
                name: { $first: '$items.name' },
                quantitySold: { $sum: '$items.quantity' },
                revenue: {
                  $sum: { $multiply: ['$items.price', '$items.quantity'] },
                },
              },
            },
            { $sort: { quantitySold: -1, revenue: -1 } },
            { $limit: 5 },
            {
              $project: {
                _id: 0,
                productId: '$_id',
                name: 1,
                quantitySold: 1,
                revenue: { $round: ['$revenue', 2] },
              },
            },
          ],
        },
      },
    ]),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Product.find({ stock: { $lte: 10 } })
      .select('name stock unit')
      .sort({ stock: 1, name: 1 })
      .lean(),
  ]);

  const facet = orderAggResult[0] || {};
  const totalsDoc = facet.totals?.[0] || { totalOrders: 0, totalRevenue: 0 };

  // Ensure every valid status key is present with at least 0
  const ordersByStatus = ORDER_STATUSES.reduce((acc, st) => {
    acc[st] = 0;
    return acc;
  }, {});
  for (const row of facet.byStatus || []) {
    if (row._id) ordersByStatus[row._id] = row.count;
  }

  const revenueMap = new Map(
    (facet.revenueLast7Days || []).map((row) => [row._id, roundCurrency(row.amount)])
  );
  const revenueLast7Days = dateKeys.map((date) => ({
    date,
    amount: revenueMap.get(date) || 0,
  }));

  return sendResponse(res, 200, true, 'Admin stats retrieved successfully', {
    totalRevenue: roundCurrency(totalsDoc.totalRevenue),
    totalOrders: totalsDoc.totalOrders,
    ordersByStatus,
    totalCustomers,
    totalProducts,
    lowStockProducts,
    revenueLast7Days,
    topProducts: facet.topProducts || [],
  });
});

module.exports = { getAdminStats };
