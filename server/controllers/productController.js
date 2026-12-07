const mongoose = require('mongoose');
const Product = require('../models/Product');
const Farm = require('../models/Farm');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { generateUniqueSlug } = require('../utils/slugify');
const { cache, invalidateCachePrefixes } = require('../utils/cache');

const MAX_PAGE_SIZE = 50;

const SORT_MAP = {
  newest: { createdAt: -1 },
  price_asc: { price: 1 },
  price_desc: { price: -1 },
  rating: { rating: -1, numReviews: -1 },
};

/**
 * Escapes special regex characters in user-provided search strings.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * @desc    List products with filtering, search, sorting, and pagination
 * @route   GET /api/products
 * @access  Public
 */
const getProducts = asyncHandler(async (req, res) => {
  const {
    search,
    category,
    farm,
    season,
    featured,
    inStock,
    minPrice,
    maxPrice,
    sort = 'newest',
    page = 1,
    limit = 12,
    includeInactive,
  } = req.query;

  const isAdminIncludeInactive = includeInactive === 'true' && req.user?.role === 'admin';
  const safePage = Math.max(Number(page) || 1, 1);
  const safeLimit = Math.min(Math.max(Number(limit) || 12, 1), MAX_PAGE_SIZE);

  const cacheKey = isAdminIncludeInactive
    ? null
    : `products:list:${JSON.stringify({
        search: search || '',
        category: category || '',
        farm: farm || '',
        season: season || '',
        featured: featured || '',
        inStock: inStock || '',
        minPrice: minPrice ?? '',
        maxPrice: maxPrice ?? '',
        sort,
        page: safePage,
        limit: safeLimit,
      })}`;

  if (cacheKey) {
    const cached = cache.get(cacheKey);
    if (cached) {
      return sendResponse(res, 200, true, 'Products retrieved successfully', cached);
    }
  }

  const filter = {};
  if (!isAdminIncludeInactive) {
    filter.isActive = true;
  }

  if (search) {
    const regex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ name: regex }, { description: regex }, { category: regex }];
  }

  if (category && category !== 'All') {
    filter.category = category;
  } else if (!isAdminIncludeInactive) {
    filter.category = { $ne: 'Fast Food' };
  }

  if (farm) {
    filter.farm = farm;
  }

  if (season && season !== 'All') {
    filter.season = season;
  }

  if (featured === 'true') {
    filter.featured = true;
  }

  if (inStock === 'true') {
    filter.stock = { $gt: 0 };
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  const skip = (safePage - 1) * safeLimit;
  const sortOrder = SORT_MAP[sort] || SORT_MAP.newest;

  const [products, total] = await Promise.all([
    Product.find(filter)
      .select('-__v')
      .populate('farm', 'name slug location region farmerName certifications')
      .sort(sortOrder)
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Product.countDocuments(filter),
  ]);

  const responsePayload = {
    products,
    pagination: {
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 1,
    },
  };

  if (cacheKey) {
    cache.set(cacheKey, responsePayload);
  }

  return sendResponse(res, 200, true, 'Products retrieved successfully', responsePayload);
});

/**
 * @desc    Get single product by ID
 * @route   GET /api/products/:id
 * @access  Public
 */
const getProductById = asyncHandler(async (req, res, next) => {
  const cacheKey = `products:detail:${req.params.id}`;
  const cached = cache.get(cacheKey);
  if (cached) {
    return sendResponse(res, 200, true, 'Product retrieved successfully', cached);
  }

  const product = await Product.findById(req.params.id)
    .select('-__v')
    .populate('farm', 'name slug location region farmerName bio certifications imageUrl establishedYear')
    .lean();

  if (!product) {
    return next(new AppError('Product not found.', 404));
  }

  const responsePayload = { product };
  cache.set(cacheKey, responsePayload);

  return sendResponse(res, 200, true, 'Product retrieved successfully', responsePayload);
});

/**
 * @desc    Create a new produce listing
 * @route   POST /api/products
 * @access  Private/Admin
 */
const createProduct = asyncHandler(async (req, res, next) => {
  const farmExists = await Farm.exists({ _id: req.body.farm });
  if (!farmExists) {
    return next(new AppError('Selected origin farm does not exist.', 404));
  }

  const slug = await generateUniqueSlug(Product, req.body.name);
  const payload = { ...req.body, slug };
  if (!payload.imageUrl) delete payload.imageUrl;

  const created = await Product.create(payload);
  invalidateCachePrefixes('products:', 'farms:');
  const product = await Product.findById(created._id).populate('farm', 'name slug location');

  return sendResponse(res, 201, true, 'Product created successfully', { product });
});

/**
 * @desc    Update an existing produce listing
 * @route   PUT /api/products/:id
 * @access  Private/Admin
 */
const updateProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    return next(new AppError('Product not found.', 404));
  }

  if (req.body.farm) {
    const farmExists = await Farm.exists({ _id: req.body.farm });
    if (!farmExists) {
      return next(new AppError('Selected origin farm does not exist.', 404));
    }
  }

  if (req.body.name && req.body.name !== product.name) {
    product.slug = await generateUniqueSlug(Product, req.body.name, product._id);
  }

  Object.assign(product, req.body);
  if (!product.imageUrl) {
    product.imageUrl = 'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=900&q=80';
  }

  await product.save();
  invalidateCachePrefixes('products:', 'farms:');
  const populated = await Product.findById(product._id).populate('farm', 'name slug location');

  return sendResponse(res, 200, true, 'Product updated successfully', { product: populated });
});

/**
 * @desc    Delete a produce listing
 * @route   DELETE /api/products/:id
 * @access  Private/Admin
 */
const deleteProduct = asyncHandler(async (req, res, next) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    return next(new AppError('Product not found.', 404));
  }

  invalidateCachePrefixes('products:', 'farms:');
  return sendResponse(res, 200, true, 'Product deleted successfully', null);
});

/**
 * @desc    Validate cart product IDs/slugs against live inventory (uncached)
 * @route   POST /api/products/validate
 * @access  Public
 */
const validateProducts = asyncHandler(async (req, res) => {
  const { productIds } = req.body;
  const objectIds = [];
  const slugs = [];

  for (const rawId of productIds) {
    const trimmed = String(rawId || '').trim();
    if (!trimmed) continue;
    if (mongoose.Types.ObjectId.isValid(trimmed)) {
      objectIds.push(trimmed);
    } else {
      slugs.push(trimmed.toLowerCase());
    }
  }

  const orFilters = [];
  if (objectIds.length > 0) orFilters.push({ _id: { $in: objectIds } });
  if (slugs.length > 0) orFilters.push({ slug: { $in: slugs } });

  const products =
    orFilters.length > 0
      ? await Product.find({ $or: orFilters })
          .select('_id slug name price unit imageUrl stock isActive farm')
          .populate('farm', 'name')
          .lean()
      : [];

  return sendResponse(res, 200, true, 'Products validated successfully', { products });
});

module.exports = {
  getProducts,
  getProductById,
  validateProducts,
  createProduct,
  updateProduct,
  deleteProduct,
};
