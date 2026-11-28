import { prisma } from '../config/database';
import type { TimeframeQuery } from '../types';
import { calculateEngagementRate, calculateGrowthRate } from '../utils/analytics';

export async function getOverview(userId: string, timeframe: TimeframeQuery) {
  const accountWhere = { userId, ...(timeframe.platform ? { platform: timeframe.platform } : {}) };
  const accounts = await prisma.socialAccount.findMany({ where: accountWhere, select: { id: true } });
  const accountIds = accounts.map(({ id }) => id);
  const from = timeframe.from;
  const to = timeframe.to;
  const posts = await prisma.post.findMany({
    where: { socialAccountId: { in: accountIds }, publishedAt: { gte: from, lte: to } },
    include: { socialAccount: true, metrics: { orderBy: { capturedAt: 'desc' }, take: 1 } },
    orderBy: { publishedAt: 'desc' },
  });
  const audienceHistory = await prisma.audienceMetric.findMany({
    where: { socialAccountId: { in: accountIds }, capturedAt: { gte: from, lte: to } },
    orderBy: { capturedAt: 'desc' },
    select: { socialAccountId: true, capturedAt: true, followers: true },
  });
  const latestAudiences = await prisma.audienceMetric.findMany({ where: { socialAccountId: { in: accountIds } }, orderBy: { capturedAt: 'desc' }, distinct: ['socialAccountId'] });
  const previousFrom = new Date(from.getTime() - (to.getTime() - from.getTime()));
  const previousPosts = await prisma.post.findMany({ where: { socialAccountId: { in: accountIds }, publishedAt: { gte: previousFrom, lt: from } }, include: { metrics: { orderBy: { capturedAt: 'desc' }, take: 1 } } });
  const followers = latestAudiences.reduce((sum, item) => sum + item.followers, 0);
  const reach = posts.reduce((sum, post) => sum + (post.metrics[0]?.reach ?? 0), 0);
  const engagement = posts.reduce((sum, post) => sum + (post.metrics[0]?.likes ?? 0) + (post.metrics[0]?.comments ?? 0) + (post.metrics[0]?.shares ?? 0) + (post.metrics[0]?.saves ?? 0), 0);
  const previousReach = previousPosts.reduce((sum, post) => sum + (post.metrics[0]?.reach ?? 0), 0);
  const previousEngagement = previousPosts.reduce((sum, post) => sum + (post.metrics[0]?.likes ?? 0) + (post.metrics[0]?.comments ?? 0) + (post.metrics[0]?.shares ?? 0) + (post.metrics[0]?.saves ?? 0), 0);
  const engagementRate = calculateEngagementRate({ likes: engagement, comments: 0, shares: 0, saves: 0 }, reach);
  const previousEngagementRate = calculateEngagementRate({ likes: previousEngagement, comments: 0, shares: 0, saves: 0 }, previousReach);
  const previousAudience = await prisma.audienceMetric.findMany({ where: { socialAccountId: { in: accountIds }, capturedAt: { lt: from, gte: previousFrom } }, orderBy: { capturedAt: 'desc' }, distinct: ['socialAccountId'] });
  const previousFollowers = previousAudience.reduce((sum, item) => sum + item.followers, 0);
  const audienceByDay = new Map<string, number>();
  const seenAccountDays = new Set<string>();
  for (const item of audienceHistory) {
    const date = item.capturedAt.toISOString().slice(0, 10);
    const accountDay = `${item.socialAccountId}:${date}`;
    if (seenAccountDays.has(accountDay)) continue;
    seenAccountDays.add(accountDay);
    audienceByDay.set(date, (audienceByDay.get(date) ?? 0) + item.followers);
  }
  const byDay = new Map<string, { reach: number; engagement: number }>();
  for (const post of posts) {
    const date = post.publishedAt.toISOString().slice(0, 10);
    const current = byDay.get(date) ?? { reach: 0, engagement: 0 };
    const metric = post.metrics[0];
    current.reach += metric?.reach ?? 0;
    current.engagement += (metric?.likes ?? 0) + (metric?.comments ?? 0) + (metric?.shares ?? 0) + (metric?.saves ?? 0);
    byDay.set(date, current);
  }
  return {
    totals: { followers, reach, engagementRate, posts: posts.length },
    changes: { followers: calculateGrowthRate(followers, previousFollowers), reach: calculateGrowthRate(reach, previousReach), engagementRate: calculateGrowthRate(engagementRate, previousEngagementRate), posts: calculateGrowthRate(posts.length, previousPosts.length) },
    trend: [...byDay.entries()].map(([date, item]) => ({ date, reach: item.reach, engagement: item.engagement })),
    audienceTrend: [...audienceByDay.entries()].map(([date, value]) => ({ date, followers: value })).sort((a, b) => a.date.localeCompare(b.date)),
    topPosts: posts.map((post) => {
      const metric = post.metrics[0];
      const reach = metric?.reach ?? 0;
      const rate = calculateEngagementRate({ likes: metric?.likes ?? 0, comments: metric?.comments ?? 0, shares: metric?.shares ?? 0, saves: metric?.saves ?? 0 }, reach);
      return { id: post.id, platform: post.socialAccount.platform, platformPostId: post.platformPostId, caption: post.caption, mediaType: post.mediaType, publishedAt: post.publishedAt, permalink: post.permalink, thumbnailUrl: post.thumbnailUrl, metrics: metric, engagementRate: rate, accountName: post.socialAccount.displayName ?? post.socialAccount.username };
    }).sort((a, b) => b.engagementRate - a.engagementRate).slice(0, 10),
  };
}
