import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import morgan from 'morgan';
import env from './config/env.js';
import { UPLOADS_ROOT } from './config/multer.js';
import { apiLimiter } from './middleware/rateLimiter.js';
import { issueCsrfCookie, verifyCsrf } from './middleware/csrf.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import apiRoutes from './routes/index.js';

/**
 * Constructs and configures the Express application instance without binding to a port,
 * enabling clean Supertest integration testing as well as HTTP/Socket.IO server startup.
 */
export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.clientUrl,
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-XSRF-TOKEN', 'X-CSRF-TOKEN'],
    })
  );

  if (env.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true, limit: '2mb' }));
  app.use(cookieParser(env.cookieSecret));

  // Serve locally uploaded product and seed images cleanly
  app.use('/uploads', express.static(UPLOADS_ROOT));

  // Rate limit and apply Double-Submit Cookie CSRF protection to API endpoints
  app.use('/api', apiLimiter, issueCsrfCookie, verifyCsrf, apiRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

export default createApp;
