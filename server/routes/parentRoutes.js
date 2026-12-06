import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { getChildProgress } from '../controllers/parentController.js';

const router = Router();

router.get('/child-progress', authenticateToken, getChildProgress);

export default router;
