const AppError = require('../utils/AppError');
const { sendResponse } = require('../utils/apiResponse');

/**
 * Handles unmatched API routes with a 404 JSON response.
 */
function notFound(req, res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Global Express error-handling middleware returning { success, message, data }.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let data = err.data ?? null;

  // Mongoose invalid ObjectId
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path}: ${err.value}`;
    data = null;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const duplicateField = Object.keys(err.keyValue || {})[0] || 'field';
    message = `An entry with that ${duplicateField} already exists.`;
    data = null;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    message = 'Validation failed';
    data = {
      errors: Object.values(err.errors).map((e) => ({
        field: e.path,
        message: e.message,
      })),
    };
  }

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Error]', err);
  }

  return sendResponse(res, statusCode, false, message, data);
}

module.exports = { notFound, errorHandler };
