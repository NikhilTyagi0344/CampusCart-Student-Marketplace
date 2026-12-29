import Notification from '../models/Notification.js';

/**
 * Persists an in-app notification in MongoDB and pushes a real-time Socket.IO event
 * to the recipient's personal user room if they are currently connected.
 */
export async function createNotification(
  { recipient, actor = null, type, title, message, link = '/notifications', metadata = {} },
  io = null
) {
  if (!recipient) return null;

  const notification = await Notification.create({
    recipient,
    actor,
    type,
    title,
    message,
    link,
    metadata,
  });

  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', notification);
  }

  return notification;
}
