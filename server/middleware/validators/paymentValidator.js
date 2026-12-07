const { z } = require('zod');
const { createOrderSchema } = require('./orderValidator');

const createPaymentOrderSchema = {
  body: createOrderSchema.body.omit({ paymentMethod: true }),
};

const verifyPaymentSchema = {
  body: z.object({
    razorpay_order_id: z.string().trim().min(1, 'Razorpay order ID is required'),
    razorpay_payment_id: z.string().trim().min(1, 'Razorpay payment ID is required'),
    razorpay_signature: z.string().trim().min(1, 'Razorpay signature is required'),
  }),
};

module.exports = {
  createPaymentOrderSchema,
  verifyPaymentSchema,
};
