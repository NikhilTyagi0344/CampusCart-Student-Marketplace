import supertest from 'supertest';
import mongoose from 'mongoose';
import { createApp } from '../app.js';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { ensureDefaultCategories } from '../controllers/categoryController.js';

export const TEST_MONGO_URI = 'mongodb://127.0.0.1:27017/campuscart_test';

let cachedApp = null;

/**
 * Connects to a dedicated isolated test database so automated tests never
 * modify or delete the user's seeded `campuscart` development database.
 */
export async function setupTestEnv() {
  process.env.NODE_ENV = 'test';
  await connectDatabase(TEST_MONGO_URI);
  await clearTestDatabase();
  await ensureDefaultCategories();
  if (!cachedApp) {
    cachedApp = createApp();
  }
  return cachedApp;
}

export async function clearTestDatabase() {
  if (mongoose.connection.readyState === 1) {
    const collections = await mongoose.connection.db.collections();
    await Promise.all(collections.map((c) => c.deleteMany({})));
  }
}

export async function teardownTestEnv() {
  await clearTestDatabase();
  await disconnectDatabase();
}

/**
 * Creates a cookie-aware Supertest agent pre-seeded with a valid XSRF-TOKEN cookie
 * and a helper `withCsrf(req)` method for state-changing requests.
 */
export async function createCsrfAgent(app) {
  const agent = supertest.agent(app);
  const csrfRes = await agent.get('/api/auth/csrf-token');
  const csrfToken = csrfRes.body.csrfToken;
  return { agent, csrfToken };
}
