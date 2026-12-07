const Coupon = require('../models/Coupon');
const Order = require('../models/Order');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');

/**
 * Rounds currency values to two decimal places.
 */
function roundCurrency(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Validates a coupon code against expiry, minimum subtotal, global usage limit,
 * per-user limit, and calculates the exact server-side discount amount.
 */
async function evaluateCouponForUser({ code, orderSubtotal, userId }) {
  const normalizedCode = String(code || '').trim().toUpperCase();
  if (!normalizedCode) {
    throw new AppError('Coupon code is required.', 400);
  }

  const coupon = await Coupon.findOne({ code: normalizedCode }).lean();
  if (!coupon) {
    throw new AppError('Invalid coupon code.', 400);
  }

  if (!coupon.isActive) {
    throw new AppError(`Coupon "${coupon.code}" is currently inactive.`, 400);
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() <= Date.now()) {
    throw new AppError(`Coupon "${coupon.code}" has expired.`, 400);
  }

  const subtotal = Number(orderSubtotal) || 0;
  if (coupon.minOrderAmount > 0 && subtotal < coupon.minOrderAmount) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount} is required for coupon "${coupon.code}".`,
      400
    );
  }

  if (
    coupon.usageLimit !== null &&
    coupon.usageLimit !== undefined &&
    coupon.usedCount >= coupon.usageLimit
  ) {
    throw new AppError(`Coupon "${coupon.code}" has reached its usage limit.`, 400);
  }

  if (coupon.perUserLimit !== null && coupon.perUserLimit !== undefined && userId) {
    const userRedemptions = await Order.countDocuments({
      user: userId,
      couponCode: coupon.code,
      status: { $ne: 'cancelled' },
    });
    if (userRedemptions >= coupon.perUserLimit) {
      const msg =
        coupon.perUserLimit === 1
          ? `You have already used coupon "${coupon.code}".`
          : `You have already reached the ${coupon.perUserLimit}-use limit for coupon "${coupon.code}".`;
      throw new AppError(msg, 400);
    }
  }

  let rawDiscount =
    coupon.discountType === 'percent'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (
    coupon.discountType === 'percent' &&
    coupon.maxDiscount !== null &&
    coupon.maxDiscount !== undefined
  ) {
    rawDiscount = Math.min(rawDiscount, coupon.maxDiscount);
  }

  const discountAmount = roundCurrency(Math.min(Math.max(0, rawDiscount), subtotal));

  return { coupon, discountAmount };
}

/**
 * @desc    Validate a coupon code against the user's current cart total
 * @route   POST /api/coupons/validate
 * @access  Private
 */
const validateCoupon = asyncHandler(async (req, res) => {
  const { code, cartTotal, subtotal } = req.body;
  const orderSubtotal = cartTotal !== undefined ? cartTotal : subtotal;

  const { coupon, discountAmount } = await evaluateCouponForUser({
    code,
    orderSubtotal,
    userId: req.user._id,
  });

  return sendResponse(res, 200, true, `Coupon "${coupon.code}" applied!`, {
    coupon: {
      _id: coupon._id,
      code: coupon.code,
      description: coupon.description,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
      minOrderAmount: coupon.minOrderAmount,
      maxDiscount: coupon.maxDiscount,
      expiresAt: coupon.expiresAt,
    },
    discountAmount,
    finalSubtotal: roundCurrency(Math.max(0, orderSubtotal - discountAmount)),
  });
});

/**
 * @desc    List currently active, non-expired coupons available to the logged-in shopper
 * @route   GET /api/coupons/available
 * @access  Private
 */
const getAvailableCoupons = asyncHandler(async (req, res) => {
  const now = new Date();
  const candidates = await Coupon.find({
    isActive: true,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }],
  })
    .select('code description discountType discountValue minOrderAmount maxDiscount expiresAt usageLimit usedCount perUserLimit')
    .sort({ minOrderAmount: 1, createdAt: -1 })
    .lean();

  const available = candidates.filter(
    (c) => c.usageLimit === null || c.usageLimit === undefined || c.usedCount < c.usageLimit
  );

  // Check which coupons this user has already used up
  const codes = available.map((c) => c.code);
  const userOrders = codes.length
    ? await Order.aggregate([
        {
          $match: {
            user: req.user._id,
            couponCode: { $in: codes },
            status: { $ne: 'cancelled' },
          },
        },
        { $group: { _id: '$couponCode', count: { $sum: 1 } } },
      ])
    : [];
  const usedByCode = new Map(userOrders.map((u) => [u._id, u.count]));

  const coupons = available.map((c) => {
    const userUsed = usedByCode.get(c.code) || 0;
    const perUserReached =
      c.perUserLimit !== null && c.perUserLimit !== undefined && userUsed >= c.perUserLimit;
    return {
      _id: c._id,
      code: c.code,
      description: c.description,
      discountType: c.discountType,
      discountValue: c.discountValue,
      minOrderAmount: c.minOrderAmount,
      maxDiscount: c.maxDiscount,
      expiresAt: c.expiresAt,
      alreadyUsed: perUserReached,
    };
  });

  return sendResponse(res, 200, true, 'Available coupons retrieved successfully', { coupons });
});

/**
 * @desc    List all coupons for admin management
 * @route   GET /api/coupons
 * @access  Private/Admin
 */
const getAllCoupons = asyncHandler(async (req, res) => {
  const coupons = await Coupon.find().select('-__v').sort({ createdAt: -1 }).lean();
  return sendResponse(res, 200, true, 'Coupons retrieved successfully', { coupons });
});

/**
 * @desc    Create a new coupon (admin)
 * @route   POST /api/coupons
 * @access  Private/Admin
 */
const createCoupon = asyncHandler(async (req, res, next) => {
  const payload = { ...req.body };
  if (payload.discountType === 'flat') {
    payload.maxDiscount = null;
  }

  const existing = await Coupon.findOne({ code: payload.code }).lean();
  if (existing) {
    return next(new AppError(`Coupon "${payload.code}" already exists.`, 409));
  }

  const coupon = await Coupon.create(payload);
  return sendResponse(res, 201, true, 'Coupon created successfully', { coupon });
});

/**
 * @desc    Update an existing coupon (admin)
 * @route   PUT /api/coupons/:id
 * @access  Private/Admin
 */
const updateCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findById(req.params.id);
  if (!coupon) {
    return next(new AppError('Coupon not found.', 404));
  }

  const nextDiscountType = req.body.discountType ?? coupon.discountType;
  const nextDiscountValue = req.body.discountValue ?? coupon.discountValue;
  if (nextDiscountType === 'percent' && nextDiscountValue > 100) {
    return next(new AppError('Percentage discount cannot exceed 100%.', 400));
  }

  Object.assign(coupon, req.body);
  if (coupon.discountType === 'flat') {
    coupon.maxDiscount = null;
  }

  await coupon.save();
  return sendResponse(res, 200, true, 'Coupon updated successfully', { coupon });
});

/**
 * @desc    Delete a coupon (admin)
 * @route   DELETE /api/coupons/:id
 * @access  Private/Admin
 */
const deleteCoupon = asyncHandler(async (req, res, next) => {
  const coupon = await Coupon.findByIdAndDelete(req.params.id);
  if (!coupon) {
    return next(new AppError('Coupon not found.', 404));
  }
  return sendResponse(res, 200, true, 'Coupon deleted successfully', null);
});

module.exports = {
  evaluateCouponForUser,
  validateCoupon,
  getAvailableCoupons,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
};
