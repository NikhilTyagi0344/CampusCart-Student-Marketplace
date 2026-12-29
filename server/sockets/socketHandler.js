import { AUTH_COOKIE_NAME, verifyToken } from '../utils/jwt.js';
import Conversation from '../models/Conversation.js';

/**
 * Parses raw HTTP Cookie header string into a key-value map for Socket.IO handshakes.
 */
function parseCookieHeader(cookieHeader = '') {
  const cookies = {};
  if (!cookieHeader) return cookies;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = decodeURIComponent(part.slice(idx + 1).trim());
      cookies[key] = val;
    }
  }
  return cookies;
}

/**
 * Configures Socket.IO authentication and real-time buyer-seller messaging rooms,
 * typing indicators, and notification channels.
 */
export function registerSocketHandlers(io) {
  io.use((socket, next) => {
    try {
      const cookies = parseCookieHeader(socket.handshake.headers.cookie);
      const token =
        cookies[AUTH_COOKIE_NAME] ||
        socket.handshake.auth?.token ||
        null;

      if (!token) {
        return next(new Error('Socket authentication required'));
      }

      const decoded = verifyToken(token);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      next();
    } catch {
      next(new Error('Invalid or expired socket token'));
    }
  });

  io.on('connection', (socket) => {
    // Personal user room receives direct notifications and inbox updates
    socket.join(`user:${socket.userId}`);

    socket.on('conversation:join', async (conversationId) => {
      if (!conversationId) return;
      try {
        const conv = await Conversation.findById(conversationId).select('participants').lean();
        const allowed = conv?.participants?.some((p) => p.toString() === socket.userId);
        if (allowed) {
          socket.join(`conversation:${conversationId}`);
        }
      } catch {
        // Ignore malformed conversation IDs on socket frames
      }
    });

    socket.on('conversation:leave', (conversationId) => {
      if (conversationId) {
        socket.leave(`conversation:${conversationId}`);
      }
    });

    socket.on('typing:start', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:update', {
          conversationId,
          userId: socket.userId,
          isTyping: true,
        });
      }
    });

    socket.on('typing:stop', ({ conversationId }) => {
      if (conversationId) {
        socket.to(`conversation:${conversationId}`).emit('typing:update', {
          conversationId,
          userId: socket.userId,
          isTyping: false,
        });
      }
    });
  });
}
