import crypto from 'crypto';
import env from '../config/env.js';
import ApiError from '../utils/ApiError.js';

export const CSRF_COOKIE_NAME = 'XSRF-TOKEN';
const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Generates or reuses a cryptographically random CSRF cookie readable by the
 * same-origin React frontend so state-changing calls can echo it in a custom header.
 */
export function issueCsrfCookie(req, res, next) {
  if (!req.cookies || !req.cookies[CSRF_COOKIE_NAME]) {
    const token = crypto.randomBytes(32).toString('hex');
    res.cookie(CSRF_COOKIE_NAME, token, {
      httpOnly: false, // Intentionally readable by frontend JS for double-submit header
      sameSite: 'lax',
      secure: env.nodeEnv === 'production',
      path: '/',
    });
    req.csrfTokenValue = token;
  } else {
    req.csrfTokenValue = req.cookies[CSRF_COOKIE_NAME];
  }
  next();
}

/**
 * Double-Submit Cookie CSRF protection middleware.
 * Verifies that unsafe HTTP requests (POST/PUT/PATCH/DELETE) present a matching
 * `X-XSRF-TOKEN` header alongside the `XSRF-TOKEN` cookie.
 */
export function verifyCsrf(req, _res, next) {
  if (!env.csrfEnabled || SAFE_METHODS.has(req.method)) {
    return next();
  }

  const cookieToken = req.cookies?.[CSRF_COOKIE_NAME];
  const headerToken = req.headers['x-xsrf-token'] || req.headers['x-csrf-token'];

  if (!cookieToken || !headerToken || typeof headerToken !== 'string') {
    return next(new ApiError(403, 'CSRF token missing. Please refresh and try again.'));
  }

  const cookieBuf = Buffer.from(cookieToken);
  const headerBuf = Buffer.from(headerToken);

  if (cookieBuf.length !== headerBuf.length || !crypto.timingSafeEqual(cookieBuf, headerBuf)) {
    return next(new ApiError(403, 'Invalid CSRF token. Please refresh and try again.'));
  }

  next();
}
