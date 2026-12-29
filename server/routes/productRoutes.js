import { Router } from 'express';
import { body } from 'express-validator';
import {
  getHomepageData,
  getProducts,
  getSearchSuggestions,
  getRecommendations,
  getMyListings,
  getProductById,
  createProduct,
  updateProduct,
  updateProductStatus,
  deleteProduct,
} from '../controllers/productController.js';
import { protect, optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { uploadProductImages } from '../config/multer.js';

const router = Router();

const productValidation = [
  body('title').trim().isLength({ min: 3, max: 120 }).withMessage('Title must be 3-120 characters'),
  body('category').notEmpty().withMessage('Category is required'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 3000 })
    .withMessage('Description must be at least 10 characters'),
  body('originalPrice').isFloat({ min: 1 }).withMessage('Original price must be at least ₹1'),
  body('sellingPrice').isFloat({ min: 0 }).withMessage('Selling price cannot be negative'),
  body('condition')
    .isIn(['Brand New', 'Like New', 'Good', 'Fair', 'Used'])
    .withMessage('Please select a valid condition'),
  body('pickupLocation').trim().notEmpty().withMessage('Campus pickup location is required'),
];

router.get('/homepage', optionalAuth, getHomepageData);
router.get('/suggestions', optionalAuth, getSearchSuggestions);
router.get('/recommendations', optionalAuth, getRecommendations);
router.get('/my-listings', protect, getMyListings);
router.get('/', optionalAuth, getProducts);
router.get('/:id', optionalAuth, getProductById);

router.post(
  '/',
  protect,
  uploadProductImages.array('images', 6),
  productValidation,
  validateRequest,
  createProduct
);

router.put(
  '/:id',
  protect,
  uploadProductImages.array('images', 6),
  updateProduct
);

router.patch('/:id/status', protect, updateProductStatus);
router.delete('/:id', protect, deleteProduct);

export default router;
