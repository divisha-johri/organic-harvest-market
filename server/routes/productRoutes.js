const express = require('express');
const {
  getProducts,
  getProductById,
  validateProducts,
  createProduct,
  updateProduct,
  deleteProduct,
} = require('../controllers/productController');
const { protect, optionalAuth, authorize } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  createProductSchema,
  updateProductSchema,
  productIdParamSchema,
  productQuerySchema,
  validateProductsSchema,
} = require('../middleware/validators/productValidator');

const router = express.Router();

router.get('/', optionalAuth, validate(productQuerySchema), getProducts);
router.post('/validate', validate(validateProductsSchema), validateProducts);
router.get('/:id', validate(productIdParamSchema), getProductById);
router.post('/', protect, authorize('admin'), validate(createProductSchema), createProduct);
router.put('/:id', protect, authorize('admin'), validate(updateProductSchema), updateProduct);
router.delete('/:id', protect, authorize('admin'), validate(productIdParamSchema), deleteProduct);

module.exports = router;
