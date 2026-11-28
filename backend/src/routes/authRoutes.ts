import { Router } from 'express';
import { login, me, register } from '../controllers/authController';
import { verifyRequestToken } from '../middleware/auth';

const router = Router();
router.post('/register', register);
router.post('/login', login);
router.get('/me', verifyRequestToken, me);
export default router;
