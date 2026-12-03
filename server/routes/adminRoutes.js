import { Router } from 'express';
import {
  getAllStudents,
  getAllParents,
  addParent,
  updateParent,
  deleteParent,
  linkParentToStudent,
  getStats
} from '../controllers/adminController.js';

const router = Router();

router.get('/students', getAllStudents);
router.get('/parents', getAllParents);
router.post('/parents', addParent);
router.put('/parents/:id', updateParent);
router.delete('/parents/:id', deleteParent);
router.post('/parents/link', linkParentToStudent);
router.get('/admin/stats', getStats);

export default router;
