import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCategories,
  getCategoryBySlug,
  createCategory,
  updateCategory,
  deleteCategory,
} from '../controllers/categoryController.js';
import { protect, optionalAuth, authorizeRoles } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/', optionalAuth, getCategories);
router.get('/:slug', getCategoryBySlug);
router.post(
  '/',
  protect,
  authorizeRoles('admin'),
  [body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Category name must be 2-50 chars')],
  validateRequest,
  createCategory
);
router.put('/:id', protect, authorizeRoles('admin'), updateCategory);
router.delete('/:id', protect, authorizeRoles('admin'), deleteCategory);

export default router;
