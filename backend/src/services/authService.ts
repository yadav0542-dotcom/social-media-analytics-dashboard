import bcrypt from 'bcryptjs';
import { Role } from '@prisma/client';
import { prisma } from '../config/database';
import { signToken } from '../utils/jwt';

export async function registerUser(input: { name: string; email: string; password: string }) {
  const passwordHash = await bcrypt.hash(input.password, 12);
  const user = await prisma.user.create({ data: { name: input.name, email: input.email.toLowerCase(), passwordHash, role: Role.VIEWER }, select: { id: true, name: true, email: true, role: true } });
  return { user, token: signToken(user) };
}

export async function loginUser(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return null;
  const { passwordHash: _passwordHash, ...safeUser } = user;
  return { user: safeUser, token: signToken(safeUser) };
}
