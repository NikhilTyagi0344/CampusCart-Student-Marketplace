import { Router } from 'express';
import { body } from 'express-validator';
import {
  createOrder,
  getMyPurchases,
  getMySales,
  getOrderById,
  updateOrderStatus,
} from '../controllers/orderController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.post(
  '/',
  [body('pickupLocation').trim().notEmpty().withMessage('Campus pickup location is required')],
  validateRequest,
  createOrder
);
router.get('/purchases', getMyPurchases);
router.get('/sales', getMySales);
router.get('/:id', getOrderById);
router.patch(
  '/:id/status',
  [
    body('status')
      .isIn(['Accepted', 'Ready for Pickup', 'Completed', 'Cancelled'])
      .withMessage('Invalid order status'),
  ],
  validateRequest,
  updateOrderStatus
);

export default router;
