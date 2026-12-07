const crypto = require('crypto');
const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const env = require('../config/env');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { sendResponse } = require('../utils/apiResponse');
const { signToken, setTokenCookie, clearTokenCookie } = require('../utils/jwt');

let googleOAuthClient = null;
let customGoogleTokenVerifier = null;

function getGoogleOAuthClient() {
  if (!googleOAuthClient) {
    googleOAuthClient = new OAuth2Client();
  }
  return googleOAuthClient;
}

/**
 * Allows automated tests to inject a stub verifier for Google ID tokens without hitting Google JWKS.
 */
function _setGoogleTokenVerifierForTests(verifierFn) {
  customGoogleTokenVerifier = verifierFn;
}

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
    avatar: user.avatar || '',
    authProvider: user.authProvider || 'local',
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
  const { email, password, rememberMe = true } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    return next(new AppError('Invalid email or password.', 401));
  }

  if (!user.password && user.authProvider === 'google') {
    return next(
      new AppError(
        'This account uses Google Sign-In. Click "Continue with Google" or use Forgot Password to set one.',
        401
      )
    );
  }

  if (!(await user.comparePassword(password))) {
    return next(new AppError('Invalid email or password.', 401));
  }

  const token = signToken(user, { rememberMe });
  setTokenCookie(res, token, { rememberMe });

  return sendResponse(res, 200, true, 'Logged in successfully', {
    user: sanitizeUser(user),
    token,
  });
});

/**
 * @desc    Authenticate or register user via Google Sign-In ID token
 * @route   POST /api/auth/google
 * @access  Public
 */
const googleAuth = asyncHandler(async (req, res, next) => {
  const googleClientId = env.googleClientId;
  if (!googleClientId) {
    return next(
      new AppError(
        'Google Sign-In is not configured on this server (GOOGLE_CLIENT_ID is missing).',
        503
      )
    );
  }

  const { credential } = req.body;
  let payload;
  try {
    if (customGoogleTokenVerifier) {
      payload = await customGoogleTokenVerifier(credential, googleClientId);
    } else {
      const ticket = await getGoogleOAuthClient().verifyIdToken({
        idToken: credential,
        audience: googleClientId,
      });
      payload = ticket.getPayload();
    }
  } catch {
    return next(new AppError('Invalid or expired Google Sign-In token.', 401));
  }

  const googleId = payload?.sub;
  const email = payload?.email ? String(payload.email).trim().toLowerCase() : '';
  const name = payload?.name ? String(payload.name).trim() : '';
  const avatar = payload?.picture ? String(payload.picture).trim() : '';

  if (!googleId || !email) {
    return next(new AppError('Google account did not return a verified email address.', 400));
  }
  if (payload.email_verified === false) {
    return next(new AppError('Please verify your Google account email before signing in.', 401));
  }

  let user = await User.findOne({ $or: [{ googleId }, { email }] });
  let isNewUser = false;

  if (!user) {
    isNewUser = true;
    user = await User.create({
      name: name || email.split('@')[0],
      email,
      googleId,
      avatar,
      authProvider: 'google',
      role: 'customer',
    });
  } else {
    let dirty = false;
    if (!user.googleId) {
      user.googleId = googleId;
      dirty = true;
    }
    if (avatar && !user.avatar) {
      user.avatar = avatar;
      dirty = true;
    }
    if (dirty) {
      await user.save();
    }
  }

  const token = signToken(user);
  setTokenCookie(res, token);

  return sendResponse(
    res,
    isNewUser ? 201 : 200,
    true,
    isNewUser ? 'Google account registered successfully' : 'Signed in with Google successfully',
    {
      user: sanitizeUser(user),
      token,
    }
  );
});

/**
 * @desc    Generate a 15-minute password reset token (returns demo link/token when SMTP is unset)
 * @route   POST /api/auth/forgot-password
 * @access  Public
 */
const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ email });

  if (!user) {
    return sendResponse(
      res,
      200,
      true,
      'If an account exists for that email, password reset instructions are ready.',
      null
    );
  }

  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');

  user.resetPasswordToken = hashedToken;
  user.resetPasswordExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
  await user.save({ validateBeforeSave: false });

  const primaryClientUrl =
    String(env.clientUrl || 'http://localhost:5173')
      .split(',')[0]
      .trim()
      .replace(/\/+$/, '') || 'http://localhost:5173';
  const resetUrl = `${primaryClientUrl}/login?mode=reset&token=${rawToken}`;
  const isSmtpConfigured = Boolean(
    process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  );

  if (!isSmtpConfigured) {
    return sendResponse(
      res,
      200,
      true,
      'SMTP email is not configured — use this 15-minute reset link or token to update your password.',
      {
        resetUrl,
        resetToken: rawToken,
        expiresInMinutes: 15,
        deliveryMode: 'demo',
      }
    );
  }

  return sendResponse(
    res,
    200,
    true,
    'If an account exists for that email, a password reset link has been sent.',
    null
  );
});

/**
 * @desc    Reset user password using a valid unexpired reset token
 * @route   POST /api/auth/reset-password
 * @access  Public
 */
const resetPassword = asyncHandler(async (req, res, next) => {
  const { token, password } = req.body;
  const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

  const user = await User.findOne({
    resetPasswordToken: hashedToken,
    resetPasswordExpiresAt: { $gt: new Date() },
  });

  if (!user) {
    return next(new AppError('Password reset token is invalid or has expired.', 400));
  }

  user.password = password;
  user.resetPasswordToken = null;
  user.resetPasswordExpiresAt = null;
  await user.save();

  const authToken = signToken(user);
  setTokenCookie(res, authToken);

  return sendResponse(res, 200, true, 'Password updated and signed in successfully', {
    user: sanitizeUser(user),
    token: authToken,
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
  googleAuth,
  forgotPassword,
  resetPassword,
  logout,
  getMe,
  updateProfile,
  addAddress,
  updateAddress,
  deleteAddress,
  setDefaultAddress,
  _setGoogleTokenVerifierForTests,
};
