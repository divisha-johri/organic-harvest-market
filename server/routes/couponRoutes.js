const express = require('express');
const {
  validateCoupon,
  getAvailableCoupons,
  getAllCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
} = require('../controllers/couponController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createCouponSchema,
  updateCouponSchema,
  validateCouponSchema,
  couponIdParamSchema,
} = require('../middleware/validators/couponValidator');

const router = express.Router();

router.post('/validate', protect, validate(validateCouponSchema), validateCoupon);
router.get('/available', protect, getAvailableCoupons);

router.get('/', protect, authorize('admin'), getAllCoupons);
router.post('/', protect, authorize('admin'), validate(createCouponSchema), createCoupon);
router.put('/:id', protect, authorize('admin'), validate(updateCouponSchema), updateCoupon);
router.delete('/:id', protect, authorize('admin'), validate(couponIdParamSchema), deleteCoupon);

module.exports = router;
