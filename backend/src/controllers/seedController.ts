import type { RequestHandler } from 'express';
import { prisma } from '../config/database';
import { seedDemoData } from '../services/seedService';

export const seed: RequestHandler = async (_req, res, next) => {
  if (process.env.NODE_ENV === 'production') { res.status(404).json({ error: 'Not found' }); return; }
  try { await seedDemoData(prisma); res.status(201).json({ message: 'Demo analytics data is ready' }); }
  catch (error) { next(error); }
};
