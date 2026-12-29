import { Router } from 'express';
import { body } from 'express-validator';
import { createReport } from '../controllers/reportController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.post(
  '/',
  protect,
  [
    body('targetId').isMongoId().withMessage('Valid target ID is required'),
    body('reason').notEmpty().withMessage('Please choose a report reason'),
  ],
  validateRequest,
  createReport
);

export default router;
