import express from 'express';
import { authMiddleware } from '../middlewares/auth.js';
import { 
  createWorkspace, 
  joinWorkspace, 
  getWorkspaces, 
  getWorkspaceDetails 
} from '../controllers/workspaceController.js';

import { joinRateLimiter } from '../middlewares/rateLimit.js';

const router = express.Router();

// All workspace routes require standard JWT authentication
router.use(authMiddleware);

router.post('/', createWorkspace);
router.post('/join', joinRateLimiter, joinWorkspace);
router.get('/', getWorkspaces);
router.get('/:id', getWorkspaceDetails);

export default router;
