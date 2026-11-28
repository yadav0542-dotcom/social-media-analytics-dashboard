import type { RequestHandler } from 'express';
import { PlatformType } from '@prisma/client';
import { z } from 'zod';
import { listPosts } from '../services/postService';

const querySchema = z.object({ platform: z.nativeEnum(PlatformType).optional(), limit: z.coerce.number().int().min(1).max(100).default(25), cursor: z.string().optional() });
export const list: RequestHandler = async (req, res, next) => {
  try { const query = querySchema.parse(req.query); res.json({ posts: await listPosts(req.user!.id, query) }); }
  catch (error) { next(error); }
};
