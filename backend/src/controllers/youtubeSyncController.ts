
import type { RequestHandler } from 'express';
import { syncYouTubeAccount } from '../services/youtubeOAuthService';

export const sync: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const result = await syncYouTubeAccount(req.user.id);
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};
