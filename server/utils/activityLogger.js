import ActivityLog from '../models/ActivityLog.js';

/**
 * Records an audit trail entry in MongoDB without blocking primary user operations
 * if logging fails transiently.
 */
export async function logActivity({
  actor = null,
  actorRole = 'student',
  action,
  entityType = 'System',
  entityId = null,
  description,
  ipAddress = '',
  metadata = {},
}) {
  try {
    await ActivityLog.create({
      actor,
      actorRole,
      action,
      entityType,
      entityId,
      description,
      ipAddress,
      metadata,
    });
  } catch (err) {
    // Non-critical telemetry failure should not crash user transactions
    if (process.env.NODE_ENV !== 'test') {
      console.error('ActivityLog error:', err.message);
    }
  }
}
