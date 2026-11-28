import type { RequestHandler } from 'express';
import { PlatformType } from '@prisma/client';
import { z } from 'zod';
import { getOverview } from '../services/analyticsService';

const querySchema = z.object({ from: z.coerce.date().optional(), to: z.coerce.date().optional(), platform: z.nativeEnum(PlatformType).optional() });
export const overview: RequestHandler = async (req, res, next) => {
  try {
    const query = querySchema.parse(req.query);
    const to = query.to ?? new Date();
    const from = query.from ?? new Date(to.getTime() - 29 * 24 * 60 * 60 * 1000);
    if (from > to) { res.status(400).json({ error: 'from must be earlier than to' }); return; }
    res.json(await getOverview(req.user!.id, { from, to, platform: query.platform }));
  } catch (error) { next(error); }
};
