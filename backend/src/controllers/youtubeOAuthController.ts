
import type { Request, Response } from 'express';
import { env } from '../config/env';
import {
  createYouTubeAuthorizationUrl,
  completeYouTubeConnection,
} from '../services/youtubeOAuthService';

export async function startYouTubeOAuth(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    if (!req.user?.id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const url = await createYouTubeAuthorizationUrl(req.user.id);
    res.json({ url });
  } catch (error) {
    console.error('Failed to start YouTube OAuth:', error);
    res.status(500).json({ error: 'Unable to start YouTube connection' });
  }
}

export async function youtubeOAuthCallback(
  req: Request,
  res: Response,
): Promise<void> {
  const { code, state, error } = req.query;

  if (error || typeof code !== 'string' || typeof state !== 'string') {
    res.redirect(`${env.FRONTEND_URL}/settings?youtube=error`);
    return;
  }

  try {
    await completeYouTubeConnection(code, state);
    res.redirect(`${env.FRONTEND_URL}/settings?youtube=connected`);
  } catch (err) {
    console.error('YouTube OAuth callback failed:', err);
    res.redirect(`${env.FRONTEND_URL}/settings?youtube=error`);
  }
}
