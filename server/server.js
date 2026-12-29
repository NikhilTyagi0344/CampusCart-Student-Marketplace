import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import env from './config/env.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { createApp } from './app.js';
import { registerSocketHandlers } from './sockets/socketHandler.js';
import { ensureDefaultCategories } from './controllers/categoryController.js';

/**
 * Boots MongoDB, Express, and Socket.IO on the configured port (default 5001).
 */
async function startServer() {
  await connectDatabase(env.mongoUri);
  await ensureDefaultCategories();

  const app = createApp();
  const httpServer = http.createServer(app);

  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.clientUrl,
      credentials: true,
    },
  });

  app.set('io', io);
  registerSocketHandlers(io);

  httpServer.listen(env.port, () => {
    console.log(`CampusCart API & Socket.IO listening on http://localhost:${env.port}`);
  });

  const shutdown = async () => {
    await disconnectDatabase();
    httpServer.close(() => process.exit(0));
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

startServer().catch((err) => {
  console.error('Failed to start CampusCart server:', err);
  process.exit(1);
});
