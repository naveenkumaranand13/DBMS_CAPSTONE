const multer = require('multer');
const ApiError = require('../utils/ApiError');

/**
 * Convert known errors into clean JSON. Any unexpected error is logged and
 * returned as a generic 500 so internal details never leak to clients.
 */
function notFoundHandler(req, res, next) {
  next(new ApiError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Something went wrong';
  let details = err.details || null;

  // Mongoose: bad ObjectId in the URL
  if (err.name === 'CastError') {
    statusCode = 404;
    message = 'That record could not be found';
  }

  // Mongoose: schema validation
  if (err.name === 'ValidationError') {
    statusCode = 422;
    message = 'Please fix the highlighted fields';
    details = Object.values(err.errors).map((e) => ({
      field: e.path,
      message: e.message,
    }));
  }

  // MongoDB: duplicate key
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyValue || {})[0] || 'field';
    const value = err.keyValue ? err.keyValue[field] : '';
    message =
      field === 'email'
        ? 'An account with this email already exists'
        : field === 'rollNumber'
          ? 'This roll number is already registered'
          : `A record with this ${field}${value ? ` (${value})` : ''} already exists`;
    details = [{ field, message }];
  }

  // JWT
  if (err.name === 'JsonWebTokenError') {
    statusCode = 401;
    message = 'Invalid session token. Please sign in again.';
  }
  if (err.name === 'TokenExpiredError') {
    statusCode = 401;
    message = 'Your session has expired. Please sign in again.';
  }

  // Body parser / multer
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Request body is not valid JSON';
  }
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image is too large. Maximum size is 5 MB.'
        : `Upload failed: ${err.message}`;
  }

  if (statusCode >= 500) {
    console.error('[error]', err);
    if (process.env.NODE_ENV === 'production') {
      message = 'Something went wrong on our side. Please try again.';
      details = null;
    }
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(details ? { errors: details } : {}),
  });
}

module.exports = { notFoundHandler, errorHandler };
