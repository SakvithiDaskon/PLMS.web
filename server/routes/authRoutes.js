import { Router } from 'express';
<<<<<<< Updated upstream
import { login, register } from '../controllers/authController.js';
=======
import { login, register, getMe, forgotPassword, resetPassword } from '../controllers/authController.js';
import { authenticateToken } from '../middleware/authMiddleware.js';
>>>>>>> Stashed changes

const router = Router();

router.post('/login', login);
router.post('/register', register);
<<<<<<< Updated upstream
=======
router.post('/forgot-password', forgotPassword);
router.post('/reset-password', resetPassword);
router.get('/me', authenticateToken, getMe);
>>>>>>> Stashed changes

export default router;
