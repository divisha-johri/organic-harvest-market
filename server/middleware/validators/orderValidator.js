const { z } = require('zod');
const { ORDER_STATUSES, PAYMENT_METHODS, PAYMENT_STATUSES } = require('../../models/Order');
const {
  INDIAN_STATES_AND_UTS,
  INDIA_PINCODE_REGEX,
  INDIA_PHONE_REGEX,
  ADDRESS_TYPES,
  normalizeIndianState,
  isPlausibleIndianStreet,
} = require('../../utils/indiaData');

const objectIdRegex = /^[a-f\d]{24}$/i;

const itemIdentifierSchema = z.string().trim().min(1, 'Product identifier is required').max(150);

const shippingAddressSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Full name is required').max(100),
    phone: z
      .string()
      .trim()
      .regex(INDIA_PHONE_REGEX, 'Enter a valid 10-digit Indian mobile number starting with 6-9'),
    street: z
      .string()
      .trim()
      .min(8, 'Street / delivery address must be at least 8 characters')
      .max(150)
      .refine(isPlausibleIndianStreet, {
        message: 'Please enter a valid street or locality address (avoid random characters)',
      }),
    landmark: z.string().trim().max(120).optional().default(''),
    locality: z.string().trim().max(120).optional().default(''),
    pincode: z
      .string()
      .trim()
      .regex(INDIA_PINCODE_REGEX, 'Enter a valid 6-digit Indian pincode (cannot start with 0)')
      .optional(),
    postalCode: z.string().trim().optional(),
    city: z.string().trim().min(2, 'City / District is required').max(80),
    state: z
      .string()
      .trim()
      .transform((val) => normalizeIndianState(val) || val)
      .refine((val) => INDIAN_STATES_AND_UTS.includes(val), {
        message: 'Select a valid Indian state or Union Territory',
      }),
    country: z
      .literal('India', {
        errorMap: () => ({ message: 'Delivery is only available within India' }),
      })
      .default('India'),
    addressType: z.enum(ADDRESS_TYPES).optional().default('Home'),
    coordinates: z
      .object({
        lat: z.coerce.number().min(-90, 'Invalid latitude').max(90, 'Invalid latitude'),
        lng: z.coerce.number().min(-180, 'Invalid longitude').max(180, 'Invalid longitude'),
      })
      .nullish()
      .transform((val) => val || undefined),
  })
  .superRefine((addr, ctx) => {
    if (!addr.pincode) {
      const fallback = (addr.postalCode || '').trim();
      if (!INDIA_PINCODE_REGEX.test(fallback)) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pincode'],
          message: 'Enter a valid 6-digit Indian pincode (cannot start with 0)',
        });
      }
    }
  })
  .transform((addr) => {
    const pin = (addr.pincode || addr.postalCode || '').trim();
    return {
      ...addr,
      pincode: pin,
      postalCode: pin,
      country: 'India',
    };
  });

const normalizedPaymentMethod = z.preprocess(
  (val) => {
    if (typeof val !== 'string') return val;
    const upper = val.trim().toUpperCase();
    if (upper === 'CARD') return 'ONLINE';
    return upper;
  },
  z.enum(PAYMENT_METHODS).default('COD')
);

const createOrderSchema = {
  body: z.object({
    items: z
      .array(
        z
          .object({
            productId: itemIdentifierSchema.optional(),
            _id: itemIdentifierSchema.optional(),
            id: itemIdentifierSchema.optional(),
            slug: itemIdentifierSchema.optional(),
            name: z.string().trim().max(150).optional(),
            quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(100),
          })
          .refine((item) => Boolean(item.productId || item._id || item.id || item.slug), {
            message: 'Product identifier (productId, _id, id, or slug) is required',
          })
      )
      .min(1, 'Order must contain at least one item'),
    shippingAddress: shippingAddressSchema,
    paymentMethod: normalizedPaymentMethod,
    couponCode: z.preprocess(
      (val) => (typeof val === 'string' && val.trim() === '' ? undefined : val),
      z.string().trim().max(40).optional()
    ),
    notes: z.string().trim().max(500).optional().default(''),
  }),
};

const updateOrderStatusSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid order ID'),
  }),
  body: z
    .object({
      status: z.enum(ORDER_STATUSES).optional(),
      paymentStatus: z.enum(PAYMENT_STATUSES).optional(),
    })
    .refine((body) => body.status !== undefined || body.paymentStatus !== undefined, {
      message: 'Either status or paymentStatus must be provided',
    }),
};

const orderIdParamSchema = {
  params: z.object({
    id: z.string().regex(objectIdRegex, 'Invalid order ID'),
  }),
};

module.exports = {
  createOrderSchema,
  updateOrderStatusSchema,
  orderIdParamSchema,
};
