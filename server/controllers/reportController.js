import Report from '../models/Report.js';
import Product from '../models/Product.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { logActivity } from '../utils/activityLogger.js';

/**
 * POST /api/reports
 * Submits a report for a misleading product listing, user, review, or conversation.
 */
export const createReport = asyncHandler(async (req, res) => {
  const { targetType = 'product', targetId, reason, details = '' } = req.body;

  if (!targetId || !reason) {
    throw new ApiError(400, 'Target ID and report reason are required.');
  }

  let productRef = null;
  if (targetType === 'product') {
    const product = await Product.findById(targetId).select('_id seller title');
    if (!product) {
      throw new ApiError(404, 'Reported listing not found.');
    }
    if (product.seller.toString() === req.user._id.toString()) {
      throw new ApiError(400, 'You cannot report your own listing.');
    }
    productRef = product._id;
  }

  const existingOpen = await Report.findOne({
    reporter: req.user._id,
    targetType,
    targetId,
    status: 'Pending',
  });
  if (existingOpen) {
    throw new ApiError(409, 'You have already submitted a pending report for this item.');
  }

  const report = await Report.create({
    reporter: req.user._id,
    targetType,
    targetId,
    product: productRef,
    reason,
    details: details.trim(),
  });

  await logActivity({
    actor: req.user._id,
    actorRole: req.user.role,
    action: 'REPORT_SUBMITTED',
    entityType: 'Report',
    entityId: report._id,
    description: `${req.user.fullName} reported ${targetType} (${reason}).`,
    ipAddress: req.ip,
  });

  res.status(201).json({
    success: true,
    message: 'Report submitted. Campus administrators will review it shortly.',
    report,
  });
});
