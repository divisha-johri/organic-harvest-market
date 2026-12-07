const { z } = require('zod');
const { ORDER_STATUSES, PAYMENT_METHODS } = require('../../models/Order');

const objectIdRegex = /^[a-f\d]{24}$/i;

const itemIdentifierSchema = z.string().trim().min(1, 'Product identifier is required').max(150);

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
    shippingAddress: z.object({
      fullName: z.string().trim().min(2, 'Full name is required').max(100),
      street: z.string().trim().min(3, 'Street address is required').max(150),
      city: z.string().trim().min(2, 'City is required').max(80),
      state: z.string().trim().min(2, 'State is required').max(80),
      postalCode: z.string().trim().min(3, 'Postal code is required').max(20),
      phone: z.string().trim().min(6, 'Phone number is required').max(30),
    }),
    paymentMethod: z.enum(PAYMENT_METHODS).default('card'),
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
  body: z.object({
    status: z.enum(ORDER_STATUSES),
    paymentStatus: z.enum(['pending', 'paid', 'failed']).optional(),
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
