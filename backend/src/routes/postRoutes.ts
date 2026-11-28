import { Router } from 'express';
import { list } from '../controllers/postsController';
import { verifyRequestToken } from '../middleware/auth';

const router = Router();
router.use(verifyRequestToken);
router.get('/', list);
export default router;
