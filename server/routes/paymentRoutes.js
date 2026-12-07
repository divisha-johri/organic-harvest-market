const express = require('express');
const {
  getPaymentConfig,
  createRazorpayOrder,
  verifyRazorpayPayment,
  handleRazorpayWebhook,
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createPaymentOrderSchema,
  verifyPaymentSchema,
} = require('../middleware/validators/paymentValidator');

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/create-order', protect, validate(createPaymentOrderSchema), createRazorpayOrder);
router.post('/verify', protect, validate(verifyPaymentSchema), verifyRazorpayPayment);
router.post('/webhook', handleRazorpayWebhook);

module.exports = router;
