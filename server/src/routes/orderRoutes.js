const express = require('express');
const {
  createOrder,
  getMyOrders,
  getOrderById,
  getAllOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createOrderSchema,
  updateOrderStatusSchema,
  orderIdParamSchema,
} = require('../validators/orderValidator');

const router = express.Router();

router.use(protect);

router.post('/', validate(createOrderSchema), createOrder);
router.get('/my', getMyOrders);
router.get('/', authorize('admin'), getAllOrders);
router.get('/:id', validate(orderIdParamSchema), getOrderById);
router.patch('/:id/status', authorize('admin'), validate(updateOrderStatusSchema), updateOrderStatus);

module.exports = router;
