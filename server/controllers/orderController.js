const crypto = require('crypto');
const mongoose = require('mongoose');
const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const Product = require('../models/Product');
const { evaluateCouponForUser } = require('./couponController');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { invalidateCachePrefixes } = require('../utils/cache');

const MAX_PAGE_SIZE = 50;

const FREE_SHIPPING_THRESHOLD = 50;
const STANDARD_SHIPPING_FEE = 5.99;
const TAX_RATE = 0.08;

/**
 * Generates a human-friendly order number such as GR-2026-A4F9C2.
 */
function generateOrderNumber() {
  const year = new Date().getFullYear();
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `GR-${year}-${suffix}`;
}

/**
 * Rounds currency values to two decimal places.
 */
function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * @desc    Place a new organic produce order
 * @route   POST /api/orders
 * @access  Private
 */
const createOrder = asyncHandler(async (req, res, next) => {
  const { items, shippingAddress, paymentMethod, couponCode, notes } = req.body;

  // Consolidate duplicate product identifiers (supports _id, id, productId, or slug)
  const requestedByKey = new Map();
  for (const item of items) {
    const key = String(item.productId || item._id || item.id || item.slug || '').trim();
    const existing = requestedByKey.get(key);
    if (existing) {
      existing.quantity += item.quantity;
      if (!existing.name && item.name) existing.name = item.name;
    } else {
      requestedByKey.set(key, {
        key,
        name: item.name || null,
        quantity: item.quantity,
      });
    }
  }

  const objectIds = [];
  const slugs = [];
  for (const key of requestedByKey.keys()) {
    if (mongoose.Types.ObjectId.isValid(key)) {
      objectIds.push(key);
    } else {
      slugs.push(key.toLowerCase());
    }
  }

  const orFilters = [];
  if (objectIds.length > 0) orFilters.push({ _id: { $in: objectIds } });
  if (slugs.length > 0) orFilters.push({ slug: { $in: slugs } });

  // Query without isActive filter so we can report whether each failure is missing, inactive, or low stock
  const products =
    orFilters.length > 0
      ? await Product.find({ $or: orFilters }).populate('farm', 'name').lean()
      : [];

  const productByKey = new Map();
  for (const product of products) {
    productByKey.set(product._id.toString(), product);
    if (product.slug) {
      productByKey.set(product.slug.toLowerCase(), product);
    }
  }

  const unavailableItems = [];
  const resolvedItems = [];

  for (const entry of requestedByKey.values()) {
    const lookupKey = mongoose.Types.ObjectId.isValid(entry.key)
      ? entry.key
      : entry.key.toLowerCase();
    const product = productByKey.get(lookupKey);

    if (!product) {
      const label = entry.name ? `"${entry.name}" (${entry.key})` : entry.key;
      unavailableItems.push({
        productId: entry.key,
        name: entry.name,
        reason: 'not_found',
        message: `${label}: product not found`,
      });
      continue;
    }

    if (product.isActive === false) {
      unavailableItems.push({
        productId: product._id.toString(),
        name: product.name,
        reason: 'inactive',
        message: `"${product.name}" (${product._id}): product is currently inactive`,
      });
      continue;
    }

    if (product.stock < entry.quantity) {
      unavailableItems.push({
        productId: product._id.toString(),
        name: product.name,
        reason: 'insufficient_stock',
        requested: entry.quantity,
        available: product.stock,
        message: `"${product.name}": insufficient stock (requested ${entry.quantity}, available ${product.stock})`,
      });
      continue;
    }

    resolvedItems.push({ product, quantity: entry.quantity });
  }

  if (unavailableItems.length > 0) {
    const summary = unavailableItems.map((u) => u.message).join('; ');
    return next(
      new AppError(`Unable to place order: ${summary}.`, 400, {
        unavailableItems,
      })
    );
  }

  const decremented = [];
  let appliedCouponId = null;

  try {
    const orderItems = [];
    let itemsPrice = 0;

    for (const { product, quantity } of resolvedItems) {
      // Atomic stock decrement guarded by stock >= quantity against concurrent requests
      const updated = await Product.findOneAndUpdate(
        { _id: product._id, isActive: true, stock: { $gte: quantity } },
        { $inc: { stock: -quantity } },
        { new: true }
      );

      if (!updated) {
        const latest = await Product.findById(product._id).select('stock isActive').lean();
        const available = latest?.stock ?? 0;
        const message =
          latest && latest.isActive === false
            ? `"${product.name}" (${product._id}): product is currently inactive.`
            : `"${product.name}": insufficient stock (requested ${quantity}, available ${available}).`;
        throw new AppError(message, 409);
      }

      decremented.push({ productId: product._id, quantity });

      itemsPrice += product.price * quantity;
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity,
        unit: product.unit,
        imageUrl: product.imageUrl,
        farmName: product.farm?.name || 'Partner Farm',
      });
    }

    itemsPrice = roundCurrency(itemsPrice);

    // Re-validate and recompute any coupon server-side (never trust client discount values)
    let appliedCouponCode = null;
    let discountAmount = 0;
    if (couponCode) {
      const { coupon, discountAmount: computedDiscount } = await evaluateCouponForUser({
        code: couponCode,
        orderSubtotal: itemsPrice,
        userId: req.user._id,
      });

      const usageFilter = { _id: coupon._id, isActive: true };
      if (coupon.usageLimit !== null && coupon.usageLimit !== undefined) {
        usageFilter.usedCount = { $lt: coupon.usageLimit };
      }

      const incrementedCoupon = await Coupon.findOneAndUpdate(
        usageFilter,
        { $inc: { usedCount: 1 } },
        { new: true }
      );
      if (!incrementedCoupon) {
        throw new AppError(`Coupon "${coupon.code}" has reached its usage limit.`, 409);
      }

      appliedCouponId = incrementedCoupon._id;
      appliedCouponCode = incrementedCoupon.code;
      discountAmount = computedDiscount;
    }

    const shippingPrice = itemsPrice >= FREE_SHIPPING_THRESHOLD ? 0 : STANDARD_SHIPPING_FEE;
    const taxPrice = roundCurrency(itemsPrice * TAX_RATE);
    const totalPrice = roundCurrency(
      Math.max(0, itemsPrice - discountAmount + shippingPrice + taxPrice)
    );

    const order = await Order.create({
      orderNumber: generateOrderNumber(),
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      paymentStatus: paymentMethod === 'card' ? 'paid' : 'pending',
      itemsPrice,
      couponCode: appliedCouponCode,
      discountAmount,
      shippingPrice,
      taxPrice,
      totalPrice,
      status: paymentMethod === 'card' ? 'confirmed' : 'pending',
      notes,
    });

    invalidateCachePrefixes('products:');
    return sendResponse(res, 201, true, 'Order placed successfully', { order });
  } catch (err) {
    // Roll back stock decrements and coupon count if order creation fails
    const rollbacks = [];
    if (decremented.length > 0) {
      rollbacks.push(
        ...decremented.map(({ productId, quantity }) =>
          Product.updateOne({ _id: productId }, { $inc: { stock: quantity } })
        )
      );
    }
    if (appliedCouponId) {
      rollbacks.push(
        Coupon.updateOne(
          { _id: appliedCouponId, usedCount: { $gte: 1 } },
          { $inc: { usedCount: -1 } }
        )
      );
    }
    if (rollbacks.length > 0) {
      await Promise.all(rollbacks);
    }
    return next(err);
  }
});

/**
 * @desc    Get logged-in user's order history (paginated, max 50)
 * @route   GET /api/orders/my
 * @access  Private
 */
const getMyOrders = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || MAX_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find({ user: req.user._id })
      .select('-__v')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments({ user: req.user._id }),
  ]);

  return sendResponse(res, 200, true, 'Orders retrieved successfully', {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
  });
});

/**
 * @desc    Get single order by ID (owner or admin only)
 * @route   GET /api/orders/:id
 * @access  Private
 */
const getOrderById = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id).populate('user', 'name email').lean();
  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const isOwner = order.user?._id?.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('You do not have permission to view this order.', 403));
  }

  return sendResponse(res, 200, true, 'Order retrieved successfully', { order });
});

/**
 * @desc    Get all orders and revenue metrics (admin, paginated max 50)
 * @route   GET /api/orders
 * @access  Private/Admin
 */
const getAllOrders = asyncHandler(async (req, res) => {
  const page = Math.max(Number(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(Number(req.query.limit) || MAX_PAGE_SIZE, 1), MAX_PAGE_SIZE);
  const skip = (page - 1) * limit;

  const [orders, total] = await Promise.all([
    Order.find()
      .select('-__v')
      .populate('user', 'name email')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    Order.countDocuments(),
  ]);

  const totalRevenue = roundCurrency(
    orders
      .filter((o) => o.status !== 'cancelled')
      .reduce((sum, o) => sum + o.totalPrice, 0)
  );

  return sendResponse(res, 200, true, 'All orders retrieved successfully', {
    orders,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
    },
    summary: {
      totalOrders: total,
      totalRevenue,
      pendingCount: orders.filter((o) => o.status === 'pending').length,
      activeCount: orders.filter((o) => ['confirmed', 'harvesting', 'shipped'].includes(o.status)).length,
      deliveredCount: orders.filter((o) => o.status === 'delivered').length,
    },
  });
});

const CANCELLABLE_STATUSES = new Set(['pending', 'confirmed', 'placed']);

/**
 * Restores inventory stock for all items in a cancelled order.
 */
async function restoreOrderStock(order) {
  const ops = order.items.map((item) =>
    Product.updateOne({ _id: item.product }, { $inc: { stock: item.quantity } })
  );
  if (order.couponCode) {
    ops.push(
      Coupon.updateOne(
        { code: order.couponCode, usedCount: { $gte: 1 } },
        { $inc: { usedCount: -1 } }
      )
    );
  }
  await Promise.all(ops);
  invalidateCachePrefixes('products:');
}

/**
 * @desc    Update order fulfillment status (admin)
 * @route   PATCH /api/orders/:id/status
 * @access  Private/Admin
 */
const updateOrderStatus = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const previousStatus = order.status;
  const nextStatus = req.body.status;

  // Restore inventory if an active order is cancelled
  if (nextStatus === 'cancelled' && previousStatus !== 'cancelled') {
    await restoreOrderStock(order);
  }

  order.status = nextStatus;
  if (req.body.paymentStatus) {
    order.paymentStatus = req.body.paymentStatus;
  } else if (nextStatus === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }

  await order.save();

  return sendResponse(res, 200, true, 'Order status updated successfully', { order });
});

/**
 * @desc    Allow customer (or admin) to cancel an order while still in placed stage and restore stock
 * @route   PATCH /api/orders/:id/cancel
 * @access  Private
 */
const cancelOrder = asyncHandler(async (req, res, next) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    return next(new AppError('Order not found.', 404));
  }

  const isOwner = order.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('You do not have permission to cancel this order.', 403));
  }

  if (!CANCELLABLE_STATUSES.has(order.status)) {
    return next(
      new AppError(
        `Order cannot be cancelled once its status is "${order.status}".`,
        400
      )
    );
  }

  await restoreOrderStock(order);
  order.status = 'cancelled';
  await order.save();
  invalidateCachePrefixes('products:');

  const populated = await Order.findById(order._id).populate('user', 'name email').lean();

  return sendResponse(res, 200, true, 'Order cancelled and stock restored successfully', {
    order: populated,
  });
});

module.exports = {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
  cancelOrder,
};
