import express from 'express';
import { 
  getTasks, 
  createTask, 
  updateTask, 
  deleteTask 
} from '../controllers/taskController.js';
import { authMiddleware } from '../middlewares/auth.js';
import { workspaceMiddleware } from '../middlewares/workspace.js';

const router = express.Router();

// All task routes require standard JWT auth AND active workspace verification
router.use(authMiddleware);
router.use(workspaceMiddleware);

router.get('/', getTasks);
router.post('/', createTask);
router.put('/:id', updateTask);
router.delete('/:id', deleteTask);

export default router;
