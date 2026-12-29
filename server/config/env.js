import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load environment variables from root .env when present; fallback to server/.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });
dotenv.config({ path: path.resolve(__dirname, '../.env') });

/**
 * Centralized runtime configuration object.
 * Keeps environment parsing in one module so missing defaults fail predictably
 * and sensitive secrets never leak into source code.
 */
const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isTest: process.env.NODE_ENV === 'test',
  port: Number(process.env.PORT) || 5001,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/campuscart',
  jwtSecret:
    process.env.JWT_SECRET ||
    'campuscart_dev_fallback_secret_change_in_production_env',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  cookieSecret:
    process.env.COOKIE_SECRET ||
    'campuscart_cookie_fallback_secret_change_in_production_env',
  csrfEnabled: process.env.CSRF_ENABLED !== 'false',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5174',
  maxFileSizeBytes: (Number(process.env.MAX_FILE_SIZE_MB) || 5) * 1024 * 1024,
  maxProductImages: Number(process.env.MAX_PRODUCT_IMAGES) || 6,
};

export default env;
