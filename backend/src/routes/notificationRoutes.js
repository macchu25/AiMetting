import express from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import {
  getNotifications,
  markAllAsRead,
  markOneAsRead
} from '../controllers/notificationController.js';

const router = express.Router();

// All routes require authentication
router.use(authMiddleware);

router.get('/', getNotifications);
router.put('/read-all', markAllAsRead);
router.put('/:id/read', markOneAsRead);

export default router;
