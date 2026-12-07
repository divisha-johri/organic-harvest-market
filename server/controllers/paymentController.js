const crypto = require('crypto');
const Razorpay = require('razorpay');
const env = require('../config/env');
const Order = require('../models/Order');
const {
  generateOrderNumber,
  resolveOrderItemsAndPricing,
  commitOrderInventory,
  restoreOrderStock,
} = require('./orderController');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

const AWAITING_PAYMENT_WINDOW_MS = 30 * 60 * 1000;

/**
 * Creates a Razorpay SDK instance on demand when TEST/live keys are configured.
 */
function getRazorpayClient() {
  if (!env.isRazorpayConfigured) {
    return null;
  }
  return new Razorpay({
    key_id: env.razorpayKeyId,
    key_secret: env.razorpayKeySecret,
  });
}

/**
 * Performs a constant-time HMAC SHA256 signature comparison.
 */
function verifyHmacSignature(payload, signature, secret) {
  if (!signature || !secret) return false;
  const expected = crypto.createHmac('sha256', secret).update(payload).digest('hex');
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(String(signature).trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

/**
 * Atomically marks an awaiting_payment order as paid and decrements inventory/coupon once.
 */
async function finalizeOnlineOrderPayment({ razorpayOrderId, razorpayPaymentId }) {
  const order = await Order.findOne({ razorpayOrderId });
  if (!order) {
    throw new AppError('Order not found for this Razorpay transaction.', 404);
  }

  // Idempotent exit if already marked paid (e.g., verify + webhook race)
  if (order.paymentStatus === 'paid') {
    return order;
  }

  let inventoryTx = null;
  if (!order.stockReduced) {
    inventoryTx = await commitOrderInventory({
      orderItems: order.items,
      couponCode: order.couponCode,
      userId: order.user,
    });
  }

  try {
    order.paymentStatus = 'paid';
    order.razorpayPaymentId = razorpayPaymentId || order.razorpayPaymentId;
    order.paidAt = order.paidAt || new Date();
    order.paymentExpiresAt = null;
    order.stockReduced = true;
    if (
      order.status === 'awaiting_payment' ||
      order.status === 'pending' ||
      order.status === 'cancelled'
    ) {
      order.status = 'confirmed';
    }
    await order.save();
    return order;
  } catch (err) {
    if (inventoryTx) {
      await inventoryTx.rollback();
    }
    throw err;
  }
}

/**
 * @desc    Return whether online payment is configured (never exposes secrets)
 * @route   GET /api/payments/config
 * @access  Public
 */
const getPaymentConfig = asyncHandler(async (req, res) => {
  return sendResponse(res, 200, true, 'Payment configuration retrieved', {
    onlinePaymentEnabled: env.isRazorpayConfigured,
  });
});

/**
 * @desc    Recompute order amount on the server, create Razorpay order & awaiting_payment Order
 * @route   POST /api/payments/create-order
 * @access  Private
 */
const createRazorpayOrder = asyncHandler(async (req, res, next) => {
  const razorpay = getRazorpayClient();
  if (!razorpay) {
    return next(
      new AppError(
        'Online payments are currently disabled. Please choose Cash on Delivery.',
        503
      )
    );
  }

  const { items, shippingAddress, couponCode, notes } = req.body;
  const pricing = await resolveOrderItemsAndPricing({
    items,
    couponCode,
    userId: req.user._id,
  });

  const orderNumber = generateOrderNumber();
  const amountInPaise = Math.max(100, Math.round(pricing.totalPrice * 100));

  let rzpOrder;
  try {
    rzpOrder = await razorpay.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderNumber,
      notes: {
        orderNumber,
        userId: String(req.user._id),
      },
    });
  } catch (err) {
    const rzpMsg = err?.error?.description || err?.message || 'Unable to initiate Razorpay payment.';
    return next(new AppError(rzpMsg, 502));
  }

  const order = await Order.create({
    orderNumber,
    user: req.user._id,
    items: pricing.orderItems,
    shippingAddress,
    paymentMethod: 'ONLINE',
    paymentStatus: 'pending',
    razorpayOrderId: rzpOrder.id,
    itemsPrice: pricing.itemsPrice,
    couponCode: pricing.couponCode,
    discountAmount: pricing.discountAmount,
    shippingPrice: pricing.shippingPrice,
    taxPrice: pricing.taxPrice,
    totalPrice: pricing.totalPrice,
    status: 'awaiting_payment',
    paymentExpiresAt: new Date(Date.now() + AWAITING_PAYMENT_WINDOW_MS),
    stockReduced: false,
    notes,
  });

  return sendResponse(res, 201, true, 'Razorpay order created', {
    order,
    razorpayOrderId: rzpOrder.id,
    amount: rzpOrder.amount,
    currency: rzpOrder.currency || 'INR',
    keyId: env.razorpayKeyId,
  });
});

/**
 * @desc    Verify Razorpay checkout HMAC SHA256 signature, mark order paid, and reduce stock
 * @route   POST /api/payments/verify
 * @access  Private
 */
const verifyRazorpayPayment = asyncHandler(async (req, res, next) => {
  if (!env.isRazorpayConfigured) {
    return next(new AppError('Online payments are currently disabled.', 503));
  }

  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

  const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
  if (!order) {
    return next(new AppError('Order not found for this payment.', 404));
  }

  if (order.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    return next(new AppError('You do not have permission to verify this order.', 403));
  }

  if (order.status === 'cancelled' && order.paymentStatus !== 'paid') {
    return next(
      new AppError(
        'This payment session expired and the order was cancelled. Please place a new order.',
        409
      )
    );
  }

  const payload = `${razorpay_order_id}|${razorpay_payment_id}`;
  const isSignatureValid = verifyHmacSignature(
    payload,
    razorpay_signature,
    env.razorpayKeySecret
  );

  if (!isSignatureValid) {
    if (order.paymentStatus !== 'paid') {
      order.paymentStatus = 'failed';
      await order.save();
    }
    return next(new AppError('Payment verification failed: invalid signature.', 400));
  }

  const finalized = await finalizeOnlineOrderPayment({
    razorpayOrderId: razorpay_order_id,
    razorpayPaymentId: razorpay_payment_id,
  });

  return sendResponse(res, 200, true, 'Payment verified successfully', { order: finalized });
});

/**
 * @desc    Handle Razorpay server-to-server webhooks (payment.captured, payment.failed)
 * @route   POST /api/payments/webhook
 * @access  Public (HMAC-verified)
 */
const handleRazorpayWebhook = asyncHandler(async (req, res, next) => {
  const webhookSecret = env.razorpayWebhookSecret;
  if (!webhookSecret) {
    return next(new AppError('Razorpay webhook secret is not configured.', 503));
  }

  const signature = req.get('x-razorpay-signature');
  const rawPayload = req.rawBody
    ? req.rawBody
    : Buffer.from(JSON.stringify(req.body || {}), 'utf8');

  if (!verifyHmacSignature(rawPayload, signature, webhookSecret)) {
    return next(new AppError('Invalid Razorpay webhook signature.', 400));
  }

  const event = req.body?.event;
  const paymentEntity = req.body?.payload?.payment?.entity;
  const razorpayOrderId = paymentEntity?.order_id;
  const razorpayPaymentId = paymentEntity?.id;

  if (razorpayOrderId) {
    if (event === 'payment.captured') {
      const existing = await Order.findOne({ razorpayOrderId });
      if (existing) {
        await finalizeOnlineOrderPayment({ razorpayOrderId, razorpayPaymentId });
      }
    } else if (event === 'payment.failed') {
      const existing = await Order.findOne({ razorpayOrderId });
      if (existing && existing.paymentStatus !== 'paid') {
        await restoreOrderStock(existing);
        existing.paymentStatus = 'failed';
        existing.razorpayPaymentId = razorpayPaymentId || existing.razorpayPaymentId;
        existing.status = 'cancelled';
        await existing.save();
      }
    }
  }

  return sendResponse(res, 200, true, 'Webhook processed', { received: true });
});

module.exports = {
  verifyHmacSignature,
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
};
