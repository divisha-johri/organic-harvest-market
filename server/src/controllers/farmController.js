const Farm = require('../models/Farm');
const Product = require('../models/Product');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { generateUniqueSlug } = require('../utils/slugify');

/**
 * @desc    Get all partner farms
 * @route   GET /api/farms
 * @access  Public
 */
const getFarms = asyncHandler(async (req, res) => {
  const includeInactive = req.query.includeInactive === 'true' && req.user?.role === 'admin';
  const filter = includeInactive ? {} : { isActive: true };

  const farms = await Farm.find(filter).sort({ createdAt: -1 }).lean();

  // Attach active product count per farm
  const counts = await Product.aggregate([
    { $match: { isActive: true } },
    { $group: { _id: '$farm', count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

  const farmsWithCounts = farms.map((farm) => ({
    ...farm,
    productCount: countMap.get(farm._id.toString()) || 0,
  }));

  return sendResponse(res, 200, true, 'Farms retrieved successfully', {
    farms: farmsWithCounts,
  });
});

/**
 * @desc    Get single farm with its active produce
 * @route   GET /api/farms/:id
 * @access  Public
 */
const getFarmById = asyncHandler(async (req, res, next) => {
  const farm = await Farm.findById(req.params.id).lean();
  if (!farm) {
    return next(new AppError('Farm not found.', 404));
  }

  const products = await Product.find({ farm: farm._id, isActive: true })
    .sort({ createdAt: -1 })
    .lean();

  return sendResponse(res, 200, true, 'Farm retrieved successfully', {
    farm,
    products,
  });
});

/**
 * @desc    Create a new partner farm
 * @route   POST /api/farms
 * @access  Private/Admin
 */
const createFarm = asyncHandler(async (req, res) => {
  const slug = await generateUniqueSlug(Farm, req.body.name);
  const payload = { ...req.body, slug };
  if (!payload.imageUrl) delete payload.imageUrl;

  const farm = await Farm.create(payload);

  return sendResponse(res, 201, true, 'Farm created successfully', { farm });
});

/**
 * @desc    Update an existing farm
 * @route   PUT /api/farms/:id
 * @access  Private/Admin
 */
const updateFarm = asyncHandler(async (req, res, next) => {
  const farm = await Farm.findById(req.params.id);
  if (!farm) {
    return next(new AppError('Farm not found.', 404));
  }

  if (req.body.name && req.body.name !== farm.name) {
    farm.slug = await generateUniqueSlug(Farm, req.body.name, farm._id);
  }

  Object.assign(farm, req.body);
  if (!farm.imageUrl) {
    farm.imageUrl = 'https://images.unsplash.com/photo-1500937386664-56d1dfef3854?auto=format&fit=crop&w=900&q=80';
  }

  await farm.save();

  return sendResponse(res, 200, true, 'Farm updated successfully', { farm });
});

/**
 * @desc    Delete a farm (blocked if products still reference it)
 * @route   DELETE /api/farms/:id
 * @access  Private/Admin
 */
const deleteFarm = asyncHandler(async (req, res, next) => {
  const farm = await Farm.findById(req.params.id);
  if (!farm) {
    return next(new AppError('Farm not found.', 404));
  }

  const linkedProducts = await Product.countDocuments({ farm: farm._id });
  if (linkedProducts > 0) {
    return next(
      new AppError(
        `Cannot delete farm while ${linkedProducts} product(s) are linked to it. Reassign or remove them first.`,
        409
      )
    );
  }

  await farm.deleteOne();

  return sendResponse(res, 200, true, 'Farm deleted successfully', null);
});

module.exports = {
  getFarms,
  getFarmById,
  createFarm,
  updateFarm,
  deleteFarm,
};
