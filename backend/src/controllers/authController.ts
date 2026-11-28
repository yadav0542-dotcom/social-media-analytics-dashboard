import type { RequestHandler } from 'express';
import { z } from 'zod';
import { loginUser, registerUser } from '../services/authService';

const registerSchema = z.object({ name: z.string().trim().min(2).max(80), email: z.string().email(), password: z.string().min(10).max(128) });
const loginSchema = z.object({ email: z.string().email(), password: z.string().min(1).max(128) });

export const register: RequestHandler = async (req, res, next) => {
  try {
    const input = registerSchema.parse(req.body);
    const result = await registerUser(input);
    res.status(201).json(result);
  } catch (error) { next(error); }
};

export const login: RequestHandler = async (req, res, next) => {
  try {
    const input = loginSchema.parse(req.body);
    const result = await loginUser(input.email, input.password);
    if (!result) { res.status(401).json({ error: 'Invalid email or password' }); return; }
    res.json(result);
  } catch (error) { next(error); }
};

export const me: RequestHandler = (req, res) => {
  if (!req.user) { res.status(401).json({ error: 'Authentication required' }); return; }
  res.json({ user: req.user });
};
