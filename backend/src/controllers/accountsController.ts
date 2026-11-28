import type { RequestHandler } from 'express';
import { listAccounts } from '../services/accountService';

export const list: RequestHandler = async (req, res, next) => {
  try { res.json({ accounts: await listAccounts(req.user!.id) }); }
  catch (error) { next(error); }
};
