import { Router } from 'express';
import { seed } from '../controllers/seedController';
import { authorizeRoles, verifyRequestToken } from '../middleware/auth';

const router = Router();
router.post('/', verifyRequestToken, authorizeRoles('ADMIN'), seed);
export default router;
