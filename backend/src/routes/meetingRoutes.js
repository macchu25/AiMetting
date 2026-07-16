import express from 'express';
import { 
  uploadMeeting, 
  getMeetings, 
  getMeetingDetails, 
  deleteMeeting, 
  exportMeetingPDF 
} from '../controllers/meetingController.js';
import { authMiddleware } from '../middlewares/auth.js';
import { workspaceMiddleware } from '../middlewares/workspace.js';
import { upload } from '../middlewares/upload.js';

import { uploadRateLimiter } from '../middlewares/rateLimit.js';

const router = express.Router();

// All meeting routes require standard JWT auth AND active workspace verification
router.use(authMiddleware);
router.use(workspaceMiddleware);

router.post('/upload', uploadRateLimiter, upload.single('audio'), uploadMeeting);
router.get('/', getMeetings);
router.get('/:id', getMeetingDetails);
router.delete('/:id', deleteMeeting);
router.get('/:id/pdf', exportMeetingPDF);

export default router;
