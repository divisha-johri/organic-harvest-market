const User = require('../models/User');
const AppError = require('../utils/appError');
const asyncHandler = require('../utils/asyncHandler');
const { COOKIE_NAME, verifyToken } = require('../utils/jwt');

/**
 * Extracts a JWT from either the httpOnly cookie or Authorization Bearer header.
 */
function extractToken(req) {
  let token = req.cookies?.[COOKIE_NAME];
  if (!token && req.headers.authorization?.startsWith('Bearer ')) {
    token = req.headers.authorization.split(' ')[1];
  }
  return token || null;
}

/**
 * Extracts JWT from either httpOnly cookie or Authorization Bearer header,
 * verifies it, and attaches the authenticated user to req.user.
 */
const protect = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);

  if (!token) {
    return next(new AppError('Authentication required. Please log in.', 401));
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    return next(new AppError('Invalid or expired authentication token.', 401));
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    return next(new AppError('User belonging to this token no longer exists.', 401));
  }

  req.user = user;
  next();
});

/**
 * Optionally populates req.user if a valid JWT cookie or Bearer token is present,
 * without failing if the request is unauthenticated.
 */
const optionalAuth = asyncHandler(async (req, res, next) => {
  const token = extractToken(req);
  if (!token) return next();

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (user) req.user = user;
  } catch (err) {
    // Ignore invalid tokens on public optional-auth routes
  }
  next();
});

/**
 * Restricts route access to users holding one of the allowed roles.
 */
const authorize = (...roles) => (req, res, next) => {
  if (!req.user || !roles.includes(req.user.role)) {
    return next(new AppError('You do not have permission to perform this action.', 403));
  }
  next();
};

module.exports = { protect, optionalAuth, authorize };
