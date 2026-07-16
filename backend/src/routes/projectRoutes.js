import express from 'express';
import multer from 'multer';
import fs from 'fs';
import { authMiddleware } from '../middlewares/auth.js';
import { workspaceMiddleware } from '../middlewares/workspace.js';
import { 
  createProject, 
  getProjects, 
  updateProject,
  kickMember,
  sendProjectMessage, 
  getProjectMessages,
  getThreadReplies,
  toggleReaction,
  uploadChatAttachment,
  editMessage,
  deleteMessage,
  pinMessage,
  getPinnedMessages
} from '../controllers/projectController.js';

const router = express.Router();

const attachmentStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = process.env.UPLOAD_DIR || 'uploads';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, `chat-${Date.now()}-${file.originalname.replace(/\s+/g, '_')}`);
  }
});

const uploadAttachment = multer({
  storage: attachmentStorage,
  limits: { fileSize: 50 * 1024 * 1024 } // 50MB limit
});

// All project channels require standard JWT auth AND active workspace verification
router.use(authMiddleware);
router.use(workspaceMiddleware);

import { uploadRateLimiter } from '../middlewares/rateLimit.js';

router.get('/', getProjects);
router.post('/', createProject);
router.put('/:projectId', updateProject);
router.delete('/:projectId/members/:memberId', kickMember);
router.get('/:projectId/messages', getProjectMessages);
router.get('/:projectId/messages/:messageId/replies', getThreadReplies);
router.post('/:projectId/messages', sendProjectMessage);
router.post('/:projectId/messages/:messageId/react', toggleReaction);
router.put('/:projectId/messages/:messageId', editMessage);
router.delete('/:projectId/messages/:messageId', deleteMessage);
router.post('/:projectId/messages/:messageId/pin', pinMessage);
router.get('/:projectId/pinned-messages', getPinnedMessages);
router.post('/:projectId/upload-attachment', uploadRateLimiter, uploadAttachment.single('file'), uploadChatAttachment);

export default router;
