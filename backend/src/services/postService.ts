
import { PlatformType } from '@prisma/client';
import { prisma } from '../config/database';

export async function listPosts(
  userId: string,
  options: {
    platform?: PlatformType;
    limit: number;
    cursor?: string;
  },
) {
  const posts = await prisma.post.findMany({
    where: {
      socialAccount: {
        userId,
        ...(options.platform ? { platform: options.platform } : {}),
      },
    },
    include: {
      socialAccount: true,
      metrics: {
        orderBy: { capturedAt: 'desc' },
        take: 1,
      },
    },
    orderBy: { publishedAt: 'desc' },
    take: options.limit,
    ...(options.cursor
      ? { skip: 1, cursor: { id: options.cursor } }
      : {}),
  });

  return posts.map((post) => {
    const latestMetric = post.metrics[0] ?? null;
    const reach = latestMetric?.reach ?? 0;

    const engagement =
      (latestMetric?.likes ?? 0) +
      (latestMetric?.comments ?? 0) +
      (latestMetric?.shares ?? 0) +
      (latestMetric?.saves ?? 0);

    return {
      ...post,
      metrics: latestMetric,
      accountName:
        post.socialAccount.displayName ?? post.socialAccount.username,
      engagementRate:
        reach > 0 ? (engagement / reach) * 100 : 0,
    };
  });
}
