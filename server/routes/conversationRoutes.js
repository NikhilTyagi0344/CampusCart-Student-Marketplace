import { Router } from 'express';
import { body } from 'express-validator';
import {
  getConversations,
  startConversation,
  getMessages,
  sendMessage,
  toggleBlockParticipant,
  reportConversation,
} from '../controllers/conversationController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/', getConversations);
router.post('/', startConversation);
router.get('/:id/messages', getMessages);
router.post(
  '/:id/messages',
  [body('text').trim().notEmpty().withMessage('Message text cannot be empty')],
  validateRequest,
  sendMessage
);
router.post('/:id/block', toggleBlockParticipant);
router.post('/:id/report', reportConversation);

export default router;
