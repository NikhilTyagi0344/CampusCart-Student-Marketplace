import User from '../models/User.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Notification from '../models/Notification.js';
import Conversation from '../models/Conversation.js';
import Review from '../models/Review.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { signToken, setAuthCookie, clearAuthCookie } from '../utils/jwt.js';
import { assertValidUploadedImages, deleteLocalUploadByUrl } from '../config/multer.js';
import { logActivity } from '../utils/activityLogger.js';

/**
 * Computes real-time badge counters so the navigation bar stays synced.
 */
async function getUserBadges(userId) {
  const [cart, wishlist, unreadNotifications, conversations] = await Promise.all([
    Cart.findOne({ user: userId }).select('items').lean(),
    Wishlist.findOne({ user: userId }).select('items').lean(),
    Notification.countDocuments({ recipient: userId, isRead: false }),
    Conversation.find({ participants: userId }).select('unreadCounts').lean(),
  ]);

  const cartCount = cart?.items?.filter((i) => !i.savedForLater).length || 0;
  const wishlistCount = wishlist?.items?.length || 0;
  const unreadMessages = conversations.reduce((sum, conv) => {
    const count = conv.unreadCounts?.[userId.toString()] || 0;
    return sum + count;
  }, 0);

  return { cartCount, wishlistCount, unreadNotifications, unreadMessages };
}

/**
 * GET /api/auth/csrf-token
 * Returns the CSRF cookie value so SPA clients can initialize CSRF headers cleanly.
 */
export const getCsrfToken = (req, res) => {
  res.json({
    success: true,
    csrfToken: req.csrfTokenValue || req.cookies?.['XSRF-TOKEN'] || '',
  });
};

/**
 * POST /api/auth/register
 * Registers a new student account. Public administrator registration is strictly forbidden.
 */
export const registerStudent = asyncHandler(async (req, res) => {
  const { fullName, email, rollNumber, branch, academicYear, password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    throw new ApiError(400, 'Password and confirm password do not match.');
  }

  const normalizedEmail = email.toLowerCase().trim();
  const normalizedRoll = rollNumber.toUpperCase().trim();

  const existingEmail = await User.findOne({ email: normalizedEmail });
  if (existingEmail) {
    throw new ApiError(409, 'An account with this college email already exists.');
  }

  const existingRoll = await User.findOne({ rollNumber: normalizedRoll });
  if (existingRoll) {
    throw new ApiError(409, 'An account with this roll number is already registered.');
  }

  // Force student role regardless of any client payload to prevent privilege escalation
  const user = await User.create({
    fullName,
    email: normalizedEmail,
    rollNumber: normalizedRoll,
    branch,
    academicYear,
    password,
    role: 'student',
    lastLoginAt: new Date(),
  });

  const token = signToken(user);
  setAuthCookie(res, token);

  await logActivity({
    actor: user._id,
    actorRole: 'student',
    action: 'USER_REGISTERED',
    entityType: 'User',
    entityId: user._id,
    description: `${user.fullName} (${user.rollNumber}) registered as a student.`,
    ipAddress: req.ip,
  });

  const badges = await getUserBadges(user._id);

  res.status(201).json({
    success: true,
    message: 'Welcome to CampusCart! Your student account has been created.',
    user,
    badges,
  });
});

/**
 * POST /api/auth/login
 * Authenticates a student account and sets an HTTP-only JWT cookie.
 */
export const loginStudent = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid college email or password.');
  }

  if (user.role === 'admin') {
    throw new ApiError(403, 'Administrators must sign in through the dedicated Admin Login page.');
  }

  if (user.isSuspended) {
    throw new ApiError(
      403,
      user.suspensionReason
        ? `Account suspended: ${user.suspensionReason}`
        : 'Your account has been suspended. Please contact campus support.'
    );
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid college email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  setAuthCookie(res, token);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'USER_LOGIN',
    entityType: 'User',
    entityId: user._id,
    description: `${user.fullName} signed in.`,
    ipAddress: req.ip,
  });

  const badges = await getUserBadges(user._id);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    user: user.toJSON(),
    badges,
  });
});

/**
 * POST /api/auth/admin-login
 * Dedicated authentication endpoint for marketplace administrators.
 */
export const loginAdmin = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
  if (!user || user.role !== 'admin') {
    throw new ApiError(401, 'Invalid administrator credentials.');
  }

  if (user.isSuspended) {
    throw new ApiError(403, 'Administrator account is disabled.');
  }

  const isPasswordValid = await user.comparePassword(password);
  if (!isPasswordValid) {
    throw new ApiError(401, 'Invalid administrator credentials.');
  }

  user.lastLoginAt = new Date();
  await user.save();

  const token = signToken(user);
  setAuthCookie(res, token);

  await logActivity({
    actor: user._id,
    actorRole: 'admin',
    action: 'ADMIN_LOGIN',
    entityType: 'User',
    entityId: user._id,
    description: `Administrator ${user.fullName} signed into admin portal.`,
    ipAddress: req.ip,
  });

  const badges = await getUserBadges(user._id);

  res.json({
    success: true,
    message: 'Administrator session started.',
    user: user.toJSON(),
    badges,
  });
});

/**
 * POST /api/auth/logout
 * Clears the HTTP-only JWT cookie to terminate the session securely.
 */
export const logoutUser = asyncHandler(async (_req, res) => {
  clearAuthCookie(res);
  res.json({
    success: true,
    message: 'Logged out successfully.',
  });
});

/**
 * GET /api/auth/session
 * Non-erroring session probe for SPA initialization (returns 200 for both guests and signed-in users
 * so browsers do not log spurious 401 console errors on public landing pages).
 */
export const getSessionStatus = asyncHandler(async (req, res) => {
  if (!req.user) {
    return res.json({
      success: true,
      authenticated: false,
      user: null,
      badges: { cartCount: 0, wishlistCount: 0, unreadNotifications: 0, unreadMessages: 0 },
    });
  }
  const badges = await getUserBadges(req.user._id);
  res.json({
    success: true,
    authenticated: true,
    user: req.user,
    badges,
  });
});

/**
 * GET /api/auth/me
 * Returns the authenticated user's profile and real-time badge counts.
 */
export const getCurrentUser = asyncHandler(async (req, res) => {
  const badges = await getUserBadges(req.user._id);
  res.json({
    success: true,
    user: req.user,
    badges,
  });
});

/**
 * PUT /api/auth/profile
 * Allows authenticated users to update personal campus metadata and alert preferences.
 */
export const updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'fullName',
    'branch',
    'academicYear',
    'bio',
    'phone',
    'hostelOrBlock',
    'notificationPreferences',
  ];

  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      req.user[field] = req.body[field];
    }
  }

  await req.user.save();

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user: req.user,
  });
});

/**
 * POST /api/auth/avatar
 * Uploads and validates a new local profile picture, replacing any prior local file.
 */
export const uploadAvatar = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new ApiError(400, 'Please select an image file to upload.');
  }

  await assertValidUploadedImages([req.file]);

  const previousAvatar = req.user.avatar;
  req.user.avatar = `/uploads/avatars/${req.file.filename}`;
  await req.user.save();

  if (previousAvatar) {
    await deleteLocalUploadByUrl(previousAvatar);
  }

  res.json({
    success: true,
    message: 'Profile picture updated successfully.',
    avatar: req.user.avatar,
    user: req.user,
  });
});

/**
 * PUT /api/auth/change-password
 * Validates current password and updates to a new bcrypt-hashed password.
 */
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword, confirmNewPassword } = req.body;

  if (newPassword !== confirmNewPassword) {
    throw new ApiError(400, 'New password and confirmation do not match.');
  }

  const user = await User.findById(req.user._id).select('+password');
  const isCurrentValid = await user.comparePassword(currentPassword);
  if (!isCurrentValid) {
    throw new ApiError(400, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  const token = signToken(user);
  setAuthCookie(res, token);

  await logActivity({
    actor: user._id,
    actorRole: user.role,
    action: 'PASSWORD_CHANGED',
    entityType: 'User',
    entityId: user._id,
    description: `${user.fullName} updated their account password.`,
    ipAddress: req.ip,
  });

  res.json({
    success: true,
    message: 'Password changed successfully.',
  });
});

/**
 * GET /api/auth/sellers/:id
 * Public seller storefront profile showing ratings, campus info, listings, and reviews.
 */
export const getSellerProfile = asyncHandler(async (req, res) => {
  const seller = await User.findById(req.params.id).select(
    'fullName rollNumber branch academicYear avatar bio hostelOrBlock ratingAverage ratingCount createdAt role isSuspended'
  );

  if (!seller) {
    throw new ApiError(404, 'Seller profile not found.');
  }

  const [listings, soldCount, reviews] = await Promise.all([
    Product.find({
      seller: seller._id,
      status: 'available',
      approvalStatus: 'approved',
    })
      .populate('category', 'name slug icon')
      .sort({ createdAt: -1 })
      .lean(),
    Product.countDocuments({ seller: seller._id, status: 'sold' }),
    Review.find({ seller: seller._id, isHidden: false })
      .populate('reviewer', 'fullName avatar branch academicYear')
      .populate('product', 'title images sellingPrice')
      .sort({ createdAt: -1 })
      .limit(20)
      .lean(),
  ]);

  res.json({
    success: true,
    seller,
    stats: {
      activeListings: listings.length,
      soldItems: soldCount,
      ratingAverage: seller.ratingAverage,
      ratingCount: seller.ratingCount,
    },
    listings,
    reviews,
  });
});

/**
 * DELETE /api/auth/search-history
 * Clears the authenticated user's saved search keywords.
 */
export const clearSearchHistory = asyncHandler(async (req, res) => {
  req.user.searchHistory = [];
  await req.user.save();
  res.json({
    success: true,
    message: 'Search history cleared.',
  });
});
