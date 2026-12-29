import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCart,
  addToCart,
  toggleSaveForLater,
  removeFromCart,
  clearCart,
} from '../controllers/cartController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', getCart);
router.post(
  '/items',
  [body('productId').isMongoId().withMessage('Valid product ID is required')],
  validateRequest,
  addToCart
);
router.patch('/items/:productId', toggleSaveForLater);
router.delete('/items/:productId', removeFromCart);
router.delete('/', clearCart);

export default router;
