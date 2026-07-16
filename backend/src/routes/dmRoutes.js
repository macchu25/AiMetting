import express from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { getConversations, getMessages, sendMessage } from '../controllers/dmController.js';

const router = express.Router();

router.use(authMiddleware);

router.get('/conversations', getConversations);
router.get('/:otherUserId', getMessages);
router.post('/:otherUserId', sendMessage);

export default router;
