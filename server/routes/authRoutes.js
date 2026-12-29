import { Router } from 'express';
import { body } from 'express-validator';
import {
  getCsrfToken,
  getSessionStatus,
  registerStudent,
  loginStudent,
  loginAdmin,
  logoutUser,
  getCurrentUser,
  updateProfile,
  uploadAvatar,
  changePassword,
  getSellerProfile,
  clearSearchHistory,
} from '../controllers/authController.js';
import { optionalAuth, protect } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validate.js';
import { uploadAvatarImage } from '../config/multer.js';

const router = Router();

router.get('/csrf-token', getCsrfToken);
router.get('/session', optionalAuth, getSessionStatus);

router.post(
  '/register',
  authLimiter,
  [
    body('fullName').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
    body('email').isEmail().withMessage('Please enter a valid college email'),
    body('rollNumber').trim().isLength({ min: 3, max: 30 }).withMessage('Roll number is required'),
    body('branch').trim().notEmpty().withMessage('Branch is required'),
    body('academicYear').trim().notEmpty().withMessage('Academic year is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters long'),
    body('confirmPassword').notEmpty().withMessage('Please confirm your password'),
  ],
  validateRequest,
  registerStudent
);

router.post(
  '/login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  loginStudent
);

router.post(
  '/admin-login',
  authLimiter,
  [
    body('email').isEmail().withMessage('Valid admin email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  loginAdmin
);

router.post('/logout', logoutUser);
router.get('/me', protect, getCurrentUser);
router.put('/profile', protect, updateProfile);
router.post('/avatar', protect, uploadAvatarImage.single('avatar'), uploadAvatar);
router.put(
  '/change-password',
  protect,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters long'),
    body('confirmNewPassword').notEmpty().withMessage('Please confirm your new password'),
  ],
  validateRequest,
  changePassword
);
router.delete('/search-history', protect, clearSearchHistory);
router.get('/sellers/:id', getSellerProfile);

export default router;
