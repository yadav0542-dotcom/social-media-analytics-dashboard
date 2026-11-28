import bcrypt from 'bcryptjs';
import { MediaType, PlatformType, PrismaClient, Role } from '@prisma/client';

export async function seedDemoData(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash('ChangeMe123!', 12);
  const user = await prisma.user.upsert({ where: { email: 'admin@example.com' }, update: {}, create: { name: 'Demo Admin', email: 'admin@example.com', passwordHash, role: Role.ADMIN } });
  const account = await prisma.socialAccount.upsert({ where: { userId_platform_platformUserId: { userId: user.id, platform: PlatformType.SIMULATED, platformUserId: 'demo-channel' } }, update: {}, create: { userId: user.id, platform: PlatformType.SIMULATED, platformUserId: 'demo-channel', username: 'studio_north', displayName: 'Studio North' } });
  for (let index = 0; index < 28; index += 1) {
    const publishedAt = new Date();
    publishedAt.setDate(publishedAt.getDate() - index);
    const post = await prisma.post.upsert({ where: { socialAccountId_platformPostId: { socialAccountId: account.id, platformPostId: `demo-post-${index}` } }, update: {}, create: { socialAccountId: account.id, platformPostId: `demo-post-${index}`, caption: ['Behind the scenes from our latest launch.', 'A closer look at the details that matter.', 'The community made this one possible.'][index % 3], mediaType: index % 3 === 0 ? MediaType.REEL : MediaType.IMAGE, publishedAt, permalink: 'https://example.com/demo-post' } });
    await prisma.postMetric.upsert({ where: { postId_capturedAt: { postId: post.id, capturedAt: publishedAt } }, update: {}, create: { postId: post.id, capturedAt: publishedAt, impressions: 12000 + index * 395, reach: 7400 + index * 180, views: 6200 + index * 240, likes: 340 + (27 - index) * 12, comments: 28 + (27 - index), shares: 18 + (27 - index), saves: 31 + (27 - index) * 2 } });
  }
  await prisma.audienceMetric.create({ data: { socialAccountId: account.id, followers: 24800, following: 410 } });
}
