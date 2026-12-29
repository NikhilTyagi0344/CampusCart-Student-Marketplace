import multer from 'multer';
import ApiError from '../utils/ApiError.js';

/**
 * 404 fallback for unmatched API endpoints.
 */
export function notFoundHandler(req, _res, next) {
  next(new ApiError(404, `API route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Centralized Express error handler translating Mongoose, Multer, JWT,
 * and operational ApiError instances into clean JSON responses without leaking stack traces.
 */
export function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || [];

  // Mongoose invalid ObjectId cast error
  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier provided for ${err.path || 'resource'}.`;
  }

  // MongoDB duplicate key constraint error (E11000)
  if (err.code === 11000) {
    statusCode = 409;
    const dupFields = Object.keys(err.keyPattern || err.keyValue || {});
    const fieldName = dupFields[0] || 'field';
    message = `A record with this ${fieldName} already exists.`;
  }

  // Mongoose schema validation error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    errors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = errors[0]?.message || 'Validation failed.';
  }

  // Multer upload limit or field errors
  if (err instanceof multer.MulterError) {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'Uploaded image exceeds the maximum allowed size of 5 MB.';
    } else if (err.code === 'LIMIT_FILE_COUNT') {
      message = 'Too many images uploaded. Maximum 6 images allowed per listing.';
    } else {
      message = `File upload error: ${err.message}`;
    }
  }

  if (process.env.NODE_ENV === 'development' && statusCode >= 500) {
    console.error('[Server Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
    ...(errors.length > 0 ? { errors } : {}),
  });
}
