const express = require('express');
const {
  getProductReviews,
  createProductReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');
const validate = require('../middleware/validateMiddleware');
const {
  productReviewsQuerySchema,
  createReviewSchema,
  updateReviewSchema,
  reviewIdParamSchema,
} = require('../middleware/validators/reviewValidator');

// Mounted at /api/products/:id/reviews
const productReviewRouter = express.Router({ mergeParams: true });
productReviewRouter.get('/', validate(productReviewsQuerySchema), getProductReviews);
productReviewRouter.post('/', protect, validate(createReviewSchema), createProductReview);

// Mounted at /api/reviews
const reviewRouter = express.Router();
reviewRouter.put('/:id', protect, validate(updateReviewSchema), updateReview);
reviewRouter.delete('/:id', protect, validate(reviewIdParamSchema), deleteReview);

module.exports = {
  productReviewRouter,
  reviewRouter,
};
