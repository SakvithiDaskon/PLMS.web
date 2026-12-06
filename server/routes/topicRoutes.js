import { Router } from 'express';
import { getTopics, updateTopicProgress } from '../controllers/topicController.js';
import { optionalAuthenticate } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', optionalAuthenticate, getTopics);
router.put('/:id/progress', optionalAuthenticate, updateTopicProgress);

export default router;
