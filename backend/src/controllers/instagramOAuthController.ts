
import type { Request, Response } from 'express';
import { env } from '../config/env';
import {
  createInstagramAuthorizationUrl,
  completeInstagramConnection,
} from '../services/instagramOAuthService';

export async function startInstagramOAuth(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    if (!req.user?.id) {
      res.status(401).json({ error: 'Authentication required' });
      return;
    }

    const url = createInstagramAuthorizationUrl(req.user.id);
    res.json({ url });
  } catch (error) {
    console.error('Failed to start Instagram OAuth:', error);
    res.status(500).json({
      error: 'Unable to start Instagram connection',
    });
  }
}

export async function instagramOAuthCallback(
  req: Request,
  res: Response,
): Promise<void> {
  const { code, state, error } = req.query;

  if (
    error ||
    typeof code !== 'string' ||
    typeof state !== 'string'
  ) {
    res.redirect(`${env.FRONTEND_URL}/settings?instagram=error`);
    return;
  }

  try {
    await completeInstagramConnection(code, state);
    res.redirect(`${env.FRONTEND_URL}/settings?instagram=connected`);
  } catch (err) {
    console.error('Instagram OAuth callback failed:', err);
    res.redirect(`${env.FRONTEND_URL}/settings?instagram=error`);
  }
}
