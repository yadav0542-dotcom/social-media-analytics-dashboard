import { prisma } from '../config/database';

export async function listAccounts(userId: string) {
  return prisma.socialAccount.findMany({ where: { userId }, include: { _count: { select: { posts: true } } }, orderBy: { connectedAt: 'desc' } });
}
