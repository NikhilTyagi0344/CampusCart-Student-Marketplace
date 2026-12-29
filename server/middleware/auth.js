import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';

/**
 * Extracts JWT from HTTP-only cookie first, falling back to Authorization Bearer header
 * for API clients and automated tests.
 */
export function extractTokenFromRequest(req) {
  if (req.cookies && req.cookies[AUTH_COOKIE_NAME]) {
    return req.cookies[AUTH_COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

/**
 * Protects private routes by validating JWT, loading the current user from MongoDB,
 * and blocking suspended student accounts immediately.
 */
export const protect = asyncHandler(async (req, _res, next) => {
  const token = extractTokenFromRequest(req);
  if (!token) {
    throw new ApiError(401, 'Authentication required. Please log in to continue.');
  }

  let decoded;
  try {
    decoded = verifyToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new ApiError(401, 'Your session has expired. Please log in again.');
    }
    throw new ApiError(401, 'Invalid authentication token.');
  }

  const user = await User.findById(decoded.id);
  if (!user) {
    throw new ApiError(401, 'User account no longer exists.');
  }

  if (user.isSuspended) {
    throw new ApiError(
      403,
      user.suspensionReason
        ? `Account suspended: ${user.suspensionReason}`
        : 'Your account has been suspended by campus administrators.'
    );
  }

  req.user = user;
  next();
});

/**
 * Populates `req.user` when a valid session exists without rejecting anonymous guests.
 * Used for public endpoints (like product details) that personalize recommendations or
 * track recently viewed items when a student is logged in.
 */
export const optionalAuth = asyncHandler(async (req, _res, next) => {
  const token = extractTokenFromRequest(req);
  if (!token) {
    return next();
  }

  try {
    const decoded = verifyToken(token);
    const user = await User.findById(decoded.id);
    if (user && !user.isSuspended) {
      req.user = user;
    }
  } catch {
    // Ignore expired/invalid optional tokens so guest browsing still works
  }
  next();
});

/**
 * Role-based access control middleware enforcing strict separation between
 * student and administrator capabilities.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
}
