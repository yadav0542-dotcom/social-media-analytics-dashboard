import type { RequestHandler } from 'express';
import { syncInstagramAccount } from '../services/instagramSyncService';

export const syncInstagram: RequestHandler = async (req, res, next) => {
  try {
    if (!req.user?.id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const result = await syncInstagramAccount(req.user.id);

    res.json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};