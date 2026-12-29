import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
import Report from '../models/Report.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { createNotification } from '../utils/notificationHelper.js';

function buildParticipantKey(userIdA, userIdB, productId = null) {
  const sorted = [userIdA.toString(), userIdB.toString()].sort().join('_');
  return `${sorted}__${productId ? productId.toString() : 'general'}`;
}

/**
 * Ensures the requesting user is one of the conversation participants.
 */
function assertParticipant(conversation, userId) {
  const isParticipant = conversation.participants.some(
    (p) => (p._id ? p._id.toString() : p.toString()) === userId.toString()
  );
  if (!isParticipant) {
    throw new ApiError(403, 'Access denied: you are not a participant in this conversation.');
  }
}

/**
 * GET /api/conversations
 * Lists all conversations for the authenticated user sorted by most recent message.
 */
export const getConversations = asyncHandler(async (req, res) => {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'fullName avatar branch academicYear isSuspended')
    .populate('product', 'title images sellingPrice status pickupLocation seller')
    .sort({ updatedAt: -1 })
    .lean();

  res.json({
    success: true,
    conversations,
  });
});

/**
 * POST /api/conversations
 * Finds or creates a product-specific conversation between buyer and seller.
 */
export const startConversation = asyncHandler(async (req, res) => {
  const { recipientId, productId = null, initialMessage = '' } = req.body;

  let targetUserId = recipientId;
  let productDoc = null;

  if (productId) {
    productDoc = await Product.findById(productId);
    if (!productDoc) {
      throw new ApiError(404, 'Product listing not found.');
    }
    if (!targetUserId) {
      targetUserId = productDoc.seller.toString();
    }
  }

  if (!targetUserId) {
    throw new ApiError(400, 'Recipient user ID is required.');
  }

  if (targetUserId.toString() === req.user._id.toString()) {
    throw new ApiError(400, 'You cannot start a chat with yourself.');
  }

  const recipientUser = await User.findById(targetUserId);
  if (!recipientUser) {
    throw new ApiError(404, 'Recipient student not found.');
  }

  // Check if either user has blocked the other globally
  const senderBlockedRecipient = req.user.blockedUsers?.some(
    (id) => id.toString() === targetUserId.toString()
  );
  const recipientBlockedSender = recipientUser.blockedUsers?.some(
    (id) => id.toString() === req.user._id.toString()
  );
  if (senderBlockedRecipient || recipientBlockedSender) {
    throw new ApiError(403, 'Messaging is unavailable because one user has blocked the other.');
  }

  const participantKey = buildParticipantKey(req.user._id, targetUserId, productId);

  let conversation = await Conversation.findOne({ participantKey });
  if (!conversation) {
    conversation = await Conversation.create({
      participants: [req.user._id, targetUserId],
      participantKey,
      product: productId || null,
      unreadCounts: new Map([
        [req.user._id.toString(), 0],
        [targetUserId.toString(), 0],
      ]),
    });
  }

  if (initialMessage && initialMessage.trim()) {
    const trimmed = initialMessage.trim();
    const message = await Message.create({
      conversation: conversation._id,
      sender: req.user._id,
      recipient: targetUserId,
      text: trimmed,
    });

    const currentUnread = conversation.unreadCounts.get(targetUserId.toString()) || 0;
    conversation.unreadCounts.set(targetUserId.toString(), currentUnread + 1);
    conversation.lastMessage = {
      text: trimmed,
      sender: req.user._id,
      createdAt: message.createdAt,
    };
    await conversation.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${conversation._id}`).emit('message:new', message);
      io.to(`user:${targetUserId}`).emit('conversation:updated', {
        conversationId: conversation._id,
        message,
      });
    }

    await createNotification(
      {
        recipient: targetUserId,
        actor: req.user._id,
        type: 'new_message',
        title: `New message from ${req.user.fullName}`,
        message: trimmed.slice(0, 100),
        link: `/messages/${conversation._id}`,
        metadata: { conversationId: conversation._id },
      },
      io
    );
  }

  await conversation.populate([
    { path: 'participants', select: 'fullName avatar branch academicYear isSuspended' },
    { path: 'product', select: 'title images sellingPrice status pickupLocation seller' },
  ]);

  res.status(201).json({
    success: true,
    conversation,
  });
});

/**
 * GET /api/conversations/:id/messages
 * Retrieves full message history strictly for participants and marks incoming messages read.
 */
export const getMessages = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id)
    .populate('participants', 'fullName avatar branch academicYear isSuspended')
    .populate('product', 'title images sellingPrice status pickupLocation seller');

  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  assertParticipant(conversation, req.user._id);

  // Mark unread messages directed to current user as read
  const updateResult = await Message.updateMany(
    {
      conversation: conversation._id,
      recipient: req.user._id,
      isRead: false,
    },
    { $set: { isRead: true, readAt: new Date() } }
  );

  if (updateResult.modifiedCount > 0 || (conversation.unreadCounts.get(req.user._id.toString()) || 0) > 0) {
    conversation.unreadCounts.set(req.user._id.toString(), 0);
    await conversation.save();

    const io = req.app.get('io');
    if (io) {
      io.to(`conversation:${conversation._id}`).emit('message:read', {
        conversationId: conversation._id.toString(),
        readBy: req.user._id.toString(),
      });
    }
  }

  const messages = await Message.find({ conversation: conversation._id })
    .populate('sender', 'fullName avatar')
    .sort({ createdAt: 1 })
    .lean();

  res.json({
    success: true,
    conversation,
    messages,
  });
});

/**
 * POST /api/conversations/:id/messages
 * Sends a message in an active conversation, persists to MongoDB, and broadcasts via Socket.IO.
 */
export const sendMessage = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text || !text.trim()) {
    throw new ApiError(400, 'Message text cannot be empty.');
  }

  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  assertParticipant(conversation, req.user._id);

  if (conversation.blockedBy?.length > 0) {
    throw new ApiError(403, 'Messaging is disabled because a participant blocked this chat.');
  }

  const recipientId = conversation.participants.find(
    (p) => p.toString() !== req.user._id.toString()
  );

  const recipientUser = await User.findById(recipientId).select('blockedUsers');
  if (
    req.user.blockedUsers?.some((id) => id.toString() === recipientId.toString()) ||
    recipientUser?.blockedUsers?.some((id) => id.toString() === req.user._id.toString())
  ) {
    throw new ApiError(403, 'Cannot send message because one user has blocked the other.');
  }

  const trimmed = text.trim();
  const message = await Message.create({
    conversation: conversation._id,
    sender: req.user._id,
    recipient: recipientId,
    text: trimmed,
  });

  await message.populate('sender', 'fullName avatar');

  const currentUnread = conversation.unreadCounts.get(recipientId.toString()) || 0;
  conversation.unreadCounts.set(recipientId.toString(), currentUnread + 1);
  conversation.lastMessage = {
    text: trimmed,
    sender: req.user._id,
    createdAt: message.createdAt,
  };
  await conversation.save();

  const io = req.app.get('io');
  if (io) {
    io.to(`conversation:${conversation._id}`).emit('message:new', message);
    io.to(`user:${recipientId}`).emit('conversation:updated', {
      conversationId: conversation._id.toString(),
      message,
    });
  }

  await createNotification(
    {
      recipient: recipientId,
      actor: req.user._id,
      type: 'new_message',
      title: `New message from ${req.user.fullName}`,
      message: trimmed.slice(0, 100),
      link: `/messages/${conversation._id}`,
      metadata: { conversationId: conversation._id },
    },
    io
  );

  res.status(201).json({
    success: true,
    message,
  });
});

/**
 * POST /api/conversations/:id/block
 * Blocks or unblocks the other participant in a conversation.
 */
export const toggleBlockParticipant = asyncHandler(async (req, res) => {
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  assertParticipant(conversation, req.user._id);

  const otherId = conversation.participants.find(
    (p) => p.toString() !== req.user._id.toString()
  );

  const alreadyBlocked = conversation.blockedBy.some(
    (id) => id.toString() === req.user._id.toString()
  );

  if (alreadyBlocked) {
    conversation.blockedBy = conversation.blockedBy.filter(
      (id) => id.toString() !== req.user._id.toString()
    );
    req.user.blockedUsers = req.user.blockedUsers.filter(
      (id) => id.toString() !== otherId.toString()
    );
  } else {
    conversation.blockedBy.push(req.user._id);
    if (!req.user.blockedUsers.some((id) => id.toString() === otherId.toString())) {
      req.user.blockedUsers.push(otherId);
    }
  }

  await Promise.all([conversation.save(), req.user.save()]);

  res.json({
    success: true,
    blocked: !alreadyBlocked,
    message: !alreadyBlocked ? 'User blocked.' : 'User unblocked.',
    conversation,
  });
});

/**
 * POST /api/conversations/:id/report
 * Reports an abusive or fraudulent conversation to campus admins.
 */
export const reportConversation = asyncHandler(async (req, res) => {
  const { reason = 'Harassment or Fraud', details = '' } = req.body;
  const conversation = await Conversation.findById(req.params.id);
  if (!conversation) {
    throw new ApiError(404, 'Conversation not found.');
  }

  assertParticipant(conversation, req.user._id);

  conversation.isReported = true;
  await conversation.save();

  const report = await Report.create({
    reporter: req.user._id,
    targetType: 'conversation',
    targetId: conversation._id,
    product: conversation.product,
    reason,
    details,
  });

  res.status(201).json({
    success: true,
    message: 'Conversation reported to campus administrators.',
    report,
  });
});
