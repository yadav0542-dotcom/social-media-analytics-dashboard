import { syncInstagram } from '../controllers/instagramSyncController';
import { Router } from 'express';
import { list } from '../controllers/accountsController';
import { sync } from '../controllers/youtubeSyncController';
import {
  startYouTubeOAuth,
  youtubeOAuthCallback,
} from '../controllers/youtubeOAuthController';
import {
  startInstagramOAuth,
  instagramOAuthCallback,
} from  '../controllers/instagramOAuthController';
import { verifyRequestToken } from '../middleware/auth';

const router = Router();

// OAuth callbacks are public; providers redirect without the app's bearer token.
router.get('/youtube/callback', youtubeOAuthCallback);
router.get('/instagram/callback', instagramOAuthCallback);

// All routes below this point require application authentication.
router.use(verifyRequestToken);
router.post('/instagram/sync', syncInstagram);
router.get('/', list);

router.post('/youtube/connect', startYouTubeOAuth);
router.post('/youtube/sync', sync);

router.post('/instagram/connect', startInstagramOAuth);

export default router;
