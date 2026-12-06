import { Router } from 'express';
import {
  getAllStudents,
  addStudent,
  deleteStudent,
  getAllParents,
  addParent,
  updateParent,
  deleteParent,
  linkParentToStudent,
  getStats
} from '../controllers/adminController.js';
import { getLinkedChildForParent } from '../controllers/studentController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/students', getAllStudents);
router.post('/students', addStudent);
router.delete('/students/:id', deleteStudent);
router.get('/parents', getAllParents);
router.post('/parents', addParent);
router.put('/parents/:id', updateParent);
router.delete('/parents/:id', deleteParent);
router.post('/parents/link', linkParentToStudent);
router.get('/parent/child', authenticateToken, getLinkedChildForParent);
router.get('/admin/stats', getStats);

export default router;
