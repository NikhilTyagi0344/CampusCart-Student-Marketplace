import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReview,
  getMyReviews,
  getSellerReviews,
  updateReview,
  deleteReview,
  reportReview,
} from '../controllers/reviewController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/seller/:sellerId', getSellerReviews);
router.get('/my', protect, getMyReviews);
router.post(
  '/',
  protect,
  [
    body('orderId').isMongoId().withMessage('Valid completed order ID is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5 stars'),
    body('comment')
      .trim()
      .isLength({ min: 5, max: 1000 })
      .withMessage('Review comment must be 5-1000 characters'),
  ],
  validateRequest,
  createReview
);
router.put('/:id', protect, updateReview);
router.delete('/:id', protect, deleteReview);
router.post('/:id/report', protect, reportReview);

export default router;
