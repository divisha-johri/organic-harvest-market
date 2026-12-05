const mongoose = require('mongoose');
const Review = require('../models/Review');
const Product = require('../models/Product');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { invalidateCachePrefixes } = require('../utils/cache');

/**
 * Recalculates and persists a product's average rating and total review count
 * directly from the Review collection.
 */
async function recalculateProductRating(productId) {
  const objectId = new mongoose.Types.ObjectId(productId);
  const stats = await Review.aggregate([
    { $match: { product: objectId } },
    {
      $group: {
        _id: '$product',
        avgRating: { $avg: '$rating' },
        numReviews: { $sum: 1 },
      },
    },
  ]);

  const numReviews = stats[0]?.numReviews || 0;
  const rating = numReviews > 0 ? Math.round(stats[0].avgRating * 10) / 10 : 0;

  await Product.findByIdAndUpdate(productId, { rating, numReviews });
  invalidateCachePrefixes('products:');
  return { rating, numReviews };
}

/**
 * @desc    Get paginated reviews for a product
 * @route   GET /api/products/:id/reviews
 * @access  Public
 */
const getProductReviews = asyncHandler(async (req, res, next) => {
  const { id: productId } = req.params;
  const { page = 1, limit = 5 } = req.query;

  const product = await Product.findById(productId).select('rating numReviews').lean();
  if (!product) {
    return next(new AppError('Product not found.', 404));
  }

  const safeLimit = Math.min(Math.max(Number(limit) || 5, 1), 50);
  const skip = (page - 1) * safeLimit;
  const [reviews, total] = await Promise.all([
    Review.find({ product: productId })
      .select('-__v')
      .populate('user', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Review.countDocuments({ product: productId }),
  ]);

  return sendResponse(res, 200, true, 'Reviews retrieved successfully', {
    reviews,
    summary: {
      rating: product.rating,
      numReviews: product.numReviews,
    },
    pagination: {
      total,
      page,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  });
});

/**
 * @desc    Create a review for a product (one per user per product)
 * @route   POST /api/products/:id/reviews
 * @access  Private
 */
const createProductReview = asyncHandler(async (req, res, next) => {
  const { id: productId } = req.params;
  const { rating, comment } = req.body;

  const productExists = await Product.exists({ _id: productId });
  if (!productExists) {
    return next(new AppError('Product not found.', 404));
  }

  const existing = await Review.findOne({ user: req.user._id, product: productId });
  if (existing) {
    return next(new AppError('You have already reviewed this product.', 409));
  }

  const created = await Review.create({
    user: req.user._id,
    product: productId,
    rating,
    comment,
  });

  const productRating = await recalculateProductRating(productId);
  const review = await Review.findById(created._id).populate('user', 'name').lean();

  return sendResponse(res, 201, true, 'Review submitted successfully', {
    review,
    productRating,
  });
});

/**
 * @desc    Update an existing review (owner or admin)
 * @route   PUT /api/reviews/:id
 * @access  Private
 */
const updateReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new AppError('Review not found.', 404));
  }

  const isOwner = review.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('You do not have permission to update this review.', 403));
  }

  if (req.body.rating !== undefined) review.rating = req.body.rating;
  if (req.body.comment !== undefined) review.comment = req.body.comment;

  await review.save();
  const productRating = await recalculateProductRating(review.product);
  const populated = await Review.findById(review._id).populate('user', 'name').lean();

  return sendResponse(res, 200, true, 'Review updated successfully', {
    review: populated,
    productRating,
  });
});

/**
 * @desc    Delete a review (owner or admin)
 * @route   DELETE /api/reviews/:id
 * @access  Private
 */
const deleteReview = asyncHandler(async (req, res, next) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    return next(new AppError('Review not found.', 404));
  }

  const isOwner = review.user.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== 'admin') {
    return next(new AppError('You do not have permission to delete this review.', 403));
  }

  const productId = review.product;
  await review.deleteOne();
  const productRating = await recalculateProductRating(productId);

  return sendResponse(res, 200, true, 'Review deleted successfully', { productRating });
});

module.exports = {
  recalculateProductRating,
  getProductReviews,
  createProductReview,
  updateReview,
  deleteReview,
};
