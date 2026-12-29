import rateLimit from 'express-rate-limit';
import env from '../config/env.js';

/**
 * General API rate limiter protecting against abusive request floods.
 * Relaxed in test mode so automated integration suites execute without throttling.
 */
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 10000 : 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many requests from this IP. Please slow down and try again shortly.',
  },
});

/**
 * Stricter rate limiter applied to authentication endpoints to mitigate
 * credential stuffing and brute-force login attempts.
 */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.isTest ? 5000 : 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication attempts. Please wait a few minutes and try again.',
  },
});
