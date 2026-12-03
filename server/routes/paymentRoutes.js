import { Router } from 'express';
import { authenticateToken } from '../middleware/authMiddleware.js';
import { getPayments, uploadReceipt, submitPayment, reviewPayment } from '../controllers/paymentController.js';

const router = Router();

router.get('/', authenticateToken, getPayments);
router.post('/upload-receipt', authenticateToken, uploadReceipt);
router.post('/', authenticateToken, submitPayment);
router.put('/:id/review', authenticateToken, reviewPayment);

export default router;
