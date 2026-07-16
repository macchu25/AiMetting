import express from 'express';
import { chatWithMeeting, getChatHistory } from '../controllers/chatController.js';
import { authMiddleware } from '../middlewares/auth.js';
import { workspaceMiddleware } from '../middlewares/workspace.js';

const router = express.Router();

// All chat routes require standard JWT auth AND active workspace verification
router.use(authMiddleware);
router.use(workspaceMiddleware);

router.post('/', chatWithMeeting);
router.get('/history', getChatHistory);

export default router;
