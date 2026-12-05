const { validationResult } = require('express-validator');
const AppError = require('../utils/AppError');

/**
 * Collects express-validator errors and forwards a standardized 400 AppError.
 */
function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path || err.param || 'body',
    message: err.msg,
  }));

  return next(new AppError('Validation failed', 400, { errors }));
}

module.exports = { handleValidationErrors };
