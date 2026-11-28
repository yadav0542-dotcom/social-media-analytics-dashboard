import { Router } from 'express';
import { overview } from '../controllers/analyticsController';
import { verifyRequestToken } from '../middleware/auth';

const router = Router();
router.use(verifyRequestToken);
router.get('/overview', overview);
export default router;
