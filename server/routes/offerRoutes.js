import { Router } from 'express';
import { body } from 'express-validator';
import { createOffer, getMyOffers, respondToOffer } from '../controllers/offerController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', getMyOffers);
router.post(
  '/',
  [
    body('productId').isMongoId().withMessage('Valid product ID is required'),
    body('proposedPrice').isFloat({ min: 1 }).withMessage('Proposed price must be at least ₹1'),
  ],
  validateRequest,
  createOffer
);
router.patch(
  '/:id/respond',
  [
    body('action')
      .isIn(['accept', 'reject', 'counter', 'withdraw', 'accept_counter', 'reject_counter'])
      .withMessage('Invalid offer action'),
  ],
  validateRequest,
  respondToOffer
);

export default router;
