const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { signToken, setTokenCookie, clearTokenCookie } = require('../utils/jwt');

/**
 * Formats user document into a safe public object without sensitive fields.
 */
function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    phone: user.phone,
    address: user.address,
    addresses: user.addresses || [],
    createdAt: user.createdAt,
  };
}

/**
 * Keeps the legacy single `user.address` object synced to whichever saved address is marked default.
 */
function syncDefaultLegacyAddress(user) {
  const def = user.addresses.find((a) => a.isDefault) || user.addresses[0];
  if (!def) {
    user.address = { street: '', city: '', state: '', postalCode: '' };
    return;
  }
  user.address = {
    street: def.street,
    city: def.city,
    state: def.state,
    postalCode: def.pincode,
  };
}

/**
 * @desc    Register a new customer account
 * @route   POST /api/auth/register
 * @access  Public
 */
const register = asyncHandler(async (req, res, next) => {
  const { name, email, password, phone, address } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    return next(new AppError('An account with this email already exists.', 409));
  }

  // Always assign 'customer' role on public registration
  const user = await User.create({
    name,
    email,
    password,
    phone,
    address,
    role: 'customer',
  });

  const token = signToken(user);
  setTokenCookie(res, token);

  return sendResponse(res, 201, true, 'Account registered successfully', {
    user: sanitizeUser(user),
    token,
  });
});

/**
 * @desc    Authenticate user and issue JWT cookie + token
 * @route   POST /api/auth/login
 * @access  Public
 */
const login = asyncHandler(async (req, res, next) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user);
  setTokenCookie(res, token);

  return sendResponse(res, 200, true, 'Logged in successfully', {
    user: sanitizeUser(user),
    token,
  });
});

/**
 * @desc    Log out user by clearing auth cookie
 * @route   POST /api/auth/logout
 * @access  Public
 */
const logout = asyncHandler(async (req, res) => {
  clearTokenCookie(res);
  return sendResponse(res, 200, true, 'Logged out successfully', null);
});

/**
 * @desc    Get current authenticated user's profile
 * @route   GET /api/auth/me
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  return sendResponse(res, 200, true, 'Profile fetched successfully', {
    user: sanitizeUser(req.user),
  });
});

/**
 * @desc    Update current user's profile details
 * @route   PUT /api/auth/profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, address } = req.body;

  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (address !== undefined) {
    req.user.address = {
      ...req.user.address?.toObject?.(),
      ...address,
    };
  }

  await req.user.save();

  return sendResponse(res, 200, true, 'Profile updated successfully', {
    user: sanitizeUser(req.user),
  });
});

/**
 * @desc    Add a new saved Indian delivery address
 * @route   POST /api/auth/addresses
 * @access  Private
 */
const addAddress = asyncHandler(async (req, res) => {
  const payload = { ...req.body, country: 'India' };
  const makeDefault = Boolean(payload.isDefault) || req.user.addresses.length === 0;

  if (makeDefault) {
    req.user.addresses.forEach((addr) => {
      addr.isDefault = false;
    });
  }

  req.user.addresses.push({ ...payload, isDefault: makeDefault });
  syncDefaultLegacyAddress(req.user);
  await req.user.save();

  return sendResponse(res, 201, true, 'Delivery address saved', {
    user: sanitizeUser(req.user),
  });
});

/**
 * @desc    Update an existing saved delivery address
 * @route   PUT /api/auth/addresses/:addressId
 * @access  Private
 */
const updateAddress = asyncHandler(async (req, res, next) => {
  const addr = req.user.addresses.id(req.params.addressId);
  if (!addr) {
    return next(new AppError('Address not found.', 404));
  }

  const makeDefault = Boolean(req.body.isDefault) || (req.user.addresses.length === 1 && addr.isDefault);
  if (makeDefault) {
    req.user.addresses.forEach((item) => {
      item.isDefault = item._id.toString() === req.params.addressId;
    });
  }

  Object.assign(addr, { ...req.body, country: 'India', isDefault: makeDefault ? true : addr.isDefault });

  // Ensure at least one address stays default
  if (!req.user.addresses.some((a) => a.isDefault) && req.user.addresses.length > 0) {
    req.user.addresses[0].isDefault = true;
  }

  syncDefaultLegacyAddress(req.user);
  await req.user.save();

  return sendResponse(res, 200, true, 'Delivery address updated', {
    user: sanitizeUser(req.user),
  });
});

/**
 * @desc    Delete a saved delivery address
 * @route   DELETE /api/auth/addresses/:addressId
 * @access  Private
 */
const deleteAddress = asyncHandler(async (req, res, next) => {
  const addr = req.user.addresses.id(req.params.addressId);
  if (!addr) {
    return next(new AppError('Address not found.', 404));
  }

  const wasDefault = addr.isDefault;
  addr.deleteOne();

  if (wasDefault && req.user.addresses.length > 0) {
    req.user.addresses[0].isDefault = true;
  }

  syncDefaultLegacyAddress(req.user);
  await req.user.save();

  return sendResponse(res, 200, true, 'Delivery address deleted', {
    user: sanitizeUser(req.user),
  });
});

/**
 * @desc    Set a saved delivery address as the default
 * @route   PATCH /api/auth/addresses/:addressId/default
 * @access  Private
 */
const setDefaultAddress = asyncHandler(async (req, res, next) => {
  const addr = req.user.addresses.id(req.params.addressId);
  if (!addr) {
    return next(new AppError('Address not found.', 404));
  }

  req.user.addresses.forEach((item) => {
    item.isDefault = item._id.toString() === req.params.addressId;
  });

  syncDefaultLegacyAddress(req.user);
  await req.user.save();

  return sendResponse(res, 200, true, 'Default address updated', {
    user: sanitizeUser(req.user),
  });
});

module.exports = {
  register,
  login,
  logout,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
};
