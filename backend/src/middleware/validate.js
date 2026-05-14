const { validationResult } = require('express-validator');
const { errorResponse } = require('../utils/errors');

/**
 * Middleware: Run after express-validator chains.
 * Returns 400 with structured error array if validation fails.
 */
const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return errorResponse(
      res,
      'Validation failed',
      400,
      errors.array().map((e) => ({ field: e.path, message: e.msg }))
    );
  }
  next();
};

module.exports = { validate };
