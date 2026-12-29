import mongoose from 'mongoose';
import env from './env.js';

/**
 * Establishes a Mongoose connection to local MongoDB.
 * Uses strictQuery so undefined filter fields are stripped rather than matching everything,
 * preventing unintended data leakage in query filters.
 */
export async function connectDatabase(uri = env.mongoUri) {
  mongoose.set('strictQuery', true);

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
}

/**
 * Gracefully closes the active MongoDB connection (used by tests and shutdown hooks).
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
