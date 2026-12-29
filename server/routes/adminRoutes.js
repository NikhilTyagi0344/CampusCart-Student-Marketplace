import { Router } from 'express';
import {
  getAdminAnalytics,
  getAdminUsers,
  toggleSuspendUser,
  getAdminProducts,
  moderateProduct,
  getAdminOrders,
  getAdminReports,
  resolveReport,
  getAdminReviews,
  moderateReview,
  getActivityLogs,
  exportAdminCsv,
} from '../controllers/adminController.js';
import { protect, authorizeRoles } from '../middleware/auth.js';

const router = Router();

router.use(protect, authorizeRoles('admin'));

router.get('/analytics', getAdminAnalytics);
router.get('/users', getAdminUsers);
router.patch('/users/:id/suspend', toggleSuspendUser);
router.get('/products', getAdminProducts);
router.patch('/products/:id/moderate', moderateProduct);
router.get('/orders', getAdminOrders);
router.get('/reports', getAdminReports);
router.patch('/reports/:id', resolveReport);
router.get('/reviews', getAdminReviews);
router.patch('/reviews/:id/moderate', moderateReview);
router.get('/activity-logs', getActivityLogs);
router.get('/export/:type', exportAdminCsv);

export default router;
