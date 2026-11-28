import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { AuthenticatedUser, JwtPayload } from '../types';

export function signToken(user: AuthenticatedUser): string {
  return jwt.sign({ id: user.id, email: user.email, role: user.role }, env.JWT_SECRET, { expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'] });
}

export function verifyToken(token: string): JwtPayload {
  return jwt.verify(token, env.JWT_SECRET) as JwtPayload;
}
