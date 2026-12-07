const { z } = require('zod');
const { DISCOUNT_TYPES } = require('../../models/Coupon');

const objectIdRegex = /^[a-f\d]{24}$/i;

const nullablePositiveNumber = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? null : val),
  z.coerce.number().min(0, 'Value cannot be negative').nullable()
);

const nullablePositiveInt = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? null : val),
  z.coerce.number().int().min(1, 'Limit must be at least 1').nullable()
);

const nullableDate = z.preprocess(
  (val) => (val === '' || val === undefined || val === null ? null : val),
  z.coerce.date().nullable()
);

const couponFields = {
  code: z
    .string()
    .trim()
    .min(2, 'Coupon code must be at least 2 characters')
    .max(40, 'Coupon code cannot exceed 40 characters')
    .regex(/^[A-Za-z0-9_-]+$/, 'Coupon code can only contain letters, numbers, hyphens, and underscores')
    .transform((v) => v.toUpperCase()),
  description: z.string().trim().max(250).optional().default(''),
  discountType: z.enum(DISCOUNT_TYPES),
  discountValue: z.coerce.number().positive('Discount value must be greater than 0'),
  minOrderAmount: z.preprocess(
    (val) => (val === '' || val === undefined || val === null ? 0 : val),
    z.coerce.number().min(0, 'Minimum order amount cannot be negative')
  ),
  maxDiscount: nullablePositiveNumber.optional().default(null),
  expiresAt: nullableDate.optional().default(null),
  usageLimit: nullablePositiveInt.optional().default(null),
  perUserLimit: nullablePositiveInt.optional().default(1),
  isActive: z.boolean().optional().default(true),
};

const createCouponSchema = {
  body: z.object(couponFields).refine(
    (data) => !(data.discountType === 'percent' && data.discountValue > 100),
    {
      message: 'Percentage discount cannot exceed 100%',
      path: ['discountValue'],
    }
  ),
};

const updateCouponSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid coupon ID'),
  }),
  body: z
    .object({
      code: couponFields.code.optional(),
      description: z.string().trim().max(250).optional(),
      discountType: z.enum(DISCOUNT_TYPES).optional(),
      discountValue: z.coerce.number().positive('Discount value must be greater than 0').optional(),
      minOrderAmount: z.preprocess(
        (val) => (val === '' || val === undefined || val === null ? 0 : val),
        z.coerce.number().min(0, 'Minimum order amount cannot be negative')
      ).optional(),
      maxDiscount: nullablePositiveNumber.optional(),
      expiresAt: nullableDate.optional(),
      usageLimit: nullablePositiveInt.optional(),
      perUserLimit: nullablePositiveInt.optional(),
      isActive: z.boolean().optional(),
    })
    .refine(
      (data) =>
        !(data.discountType === 'percent' && data.discountValue !== undefined && data.discountValue > 100),
      {
        message: 'Percentage discount cannot exceed 100%',
        path: ['discountValue'],
      }
    ),
};

const validateCouponSchema = {
  body: z
    .object({
      code: z.string().trim().min(1, 'Coupon code is required').max(40).optional(),
      couponCode: z.string().trim().min(1, 'Coupon code is required').max(40).optional(),
      cartTotal: z.coerce.number().min(0, 'Cart total cannot be negative').optional(),
      subtotal: z.coerce.number().min(0, 'Cart total cannot be negative').optional(),
      total: z.coerce.number().min(0, 'Cart total cannot be negative').optional(),
      items: z
        .array(
          z.object({
            productId: z.string().trim().optional(),
            _id: z.string().trim().optional(),
            id: z.string().trim().optional(),
            slug: z.string().trim().optional(),
            quantity: z.coerce.number().int().min(1),
          })
        )
        .optional(),
    })
    .refine((data) => Boolean((data.code || data.couponCode || '').trim()), {
      message: 'Coupon code is required',
      path: ['code'],
    })
    .refine(
      (data) =>
        data.cartTotal !== undefined ||
        data.subtotal !== undefined ||
        data.total !== undefined ||
        (Array.isArray(data.items) && data.items.length > 0),
      {
        message: 'Cart total is required',
        path: ['cartTotal'],
      }
    ),
};

const couponIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid coupon ID'),
  }),
};

module.exports = {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  couponIdParamSchema,
};
