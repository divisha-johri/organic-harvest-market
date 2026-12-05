const AppError = require('../utils/AppError');

/**
 * Validates req.body, req.query, and req.params against a Zod schema object.
 * Usage: validate({ body: myBodySchema, query: myQuerySchema, params: myParamsSchema })
 */
function validate(schemas) {
  return (req, res, next) => {
    const errors = [];

    for (const part of ['params', 'query', 'body']) {
      if (!schemas[part]) continue;
      const result = schemas[part].safeParse(req[part]);
      if (!result.success) {
        for (const issue of result.error.issues) {
          errors.push({
            field: issue.path.length ? `${part}.${issue.path.join('.')}` : part,
            message: issue.message,
          });
        }
      } else {
        req[part] = result.data;
      }
    }

    if (errors.length > 0) {
      return next(new AppError('Validation failed', 400, { errors }));
    }

    next();
  };
}

module.exports = validate;
