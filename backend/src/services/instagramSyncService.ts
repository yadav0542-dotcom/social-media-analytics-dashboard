
import { MediaType, PlatformType } from '@prisma/client';
import { prisma } from '../config/database';
import { decryptToken } from '../utils/tokenEncryption';

const GRAPH_URL = 'https://graph.instagram.com/v25.0';

type InstagramMedia = {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
};

type InstagramMediaResponse = {
  data?: InstagramMedia[];
  paging?: { next?: string };
  error?: { message?: string };
};

type InsightValue = {
  name: string;
  values?: Array<{ value: number }>;
  total_value?: { value: number };
};

type InsightsResponse = {
  data?: InsightValue[];
  error?: { message?: string };
};

function mapMediaType(type: InstagramMedia['media_type']): MediaType {
  switch (type) {
    case 'IMAGE':
      return MediaType.IMAGE;
    case 'VIDEO':
      return MediaType.VIDEO;
    case 'CAROUSEL_ALBUM':
      return MediaType.CAROUSEL;
    default:
      return MediaType.OTHER;
  }
}

async function fetchPostInsights(
  mediaId: string,
  accessToken: string,
): Promise<Record<string, number>> {
  const url = new URL(`${GRAPH_URL}/${mediaId}/insights`);

  url.searchParams.set(
    'metric',
    'reach,saved,shares,views,total_interactions',
  );
  url.searchParams.set('access_token', accessToken);

  const response = await fetch(url.toString());
  const result = await response.json() as InsightsResponse;

  if (!response.ok || result.error) {
    console.warn(
      `Instagram insights unavailable for media ${mediaId}:`,
      result.error?.message ?? response.statusText,
    );
    return {};
  }

  const metrics: Record<string, number> = {};

  for (const item of result.data ?? []) {
    const value = item.total_value?.value ?? item.values?.[0]?.value;

    if (typeof value === 'number' && Number.isFinite(value)) {
      metrics[item.name] = value;
    }
  }

  return metrics;
}

export async function syncInstagramAccount(userId: string) {
  const account = await prisma.socialAccount.findFirst({
    where: {
      userId,
      platform: PlatformType.INSTAGRAM,
    },
  });

  if (!account) {
    throw new Error('No connected Instagram account found.');
  }

  if (!account.accessToken) {
    throw new Error('Instagram access token is missing.');
  }

  const accessToken = decryptToken(account.accessToken);

  const profileUrl = new URL(`${GRAPH_URL}/me`);
  profileUrl.searchParams.set(
    'fields',
    'user_id,username,followers_count,follows_count,media_count',
  );
  profileUrl.searchParams.set('access_token', accessToken);

  const profileResponse = await fetch(profileUrl.toString());

  const profile = await profileResponse.json() as {
    followers_count?: number;
    follows_count?: number;
    error?: { message?: string };
  };

  if (!profileResponse.ok || profile.error) {
    throw new Error(
      profile.error?.message ?? 'Failed to fetch Instagram profile metrics.',
    );
  }

  await prisma.audienceMetric.create({
    data: {
      socialAccountId: account.id,
      followers: profile.followers_count ?? 0,
      following: profile.follows_count ?? 0,
    },
  });

  const firstUrl = new URL(`${GRAPH_URL}/me/media`);
  firstUrl.searchParams.set(
    'fields',
    'id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count',
  );
  firstUrl.searchParams.set('limit', '50');
  firstUrl.searchParams.set('access_token', accessToken);

  let nextUrl: string | undefined = firstUrl.toString();
  let importedPosts = 0;
  let insightsSaved = 0;
  let insightsUnavailable = 0;

  while (nextUrl) {
    const response = await fetch(nextUrl);
    const result = await response.json() as InstagramMediaResponse;

    if (!response.ok || result.error) {
      throw new Error(
        result.error?.message ?? 'Failed to fetch Instagram media.',
      );
    }

    for (const media of result.data ?? []) {
      if (!media.id || !media.timestamp) continue;

      const publishedAt = new Date(media.timestamp);

      if (Number.isNaN(publishedAt.getTime())) continue;

      const post = await prisma.post.upsert({
        where: {
          socialAccountId_platformPostId: {
            socialAccountId: account.id,
            platformPostId: media.id,
          },
        },
        update: {
          caption: media.caption ?? null,
          permalink: media.permalink ?? null,
          publishedAt,
          thumbnailUrl: media.thumbnail_url ?? media.media_url ?? null,
          mediaType: mapMediaType(media.media_type),
        },
        create: {
          socialAccountId: account.id,
          platformPostId: media.id,
          caption: media.caption ?? null,
          permalink: media.permalink ?? null,
          publishedAt,
          thumbnailUrl: media.thumbnail_url ?? media.media_url ?? null,
          mediaType: mapMediaType(media.media_type),
        },
      });

      importedPosts++;

      const insights = await fetchPostInsights(media.id, accessToken);

      if (
        Object.keys(insights).length === 0 &&
        media.like_count === undefined &&
        media.comments_count === undefined
      ) {
        insightsUnavailable++;
        continue;
      }

      await prisma.postMetric.create({
        data: {
          postId: post.id,
          capturedAt: new Date(),
          reach: Math.round(insights.reach ?? 0),
          views: Math.round(insights.views ?? 0),
          impressions: 0,
          likes: media.like_count ?? 0,
          comments: media.comments_count ?? 0,
          shares: Math.round(insights.shares ?? 0),
          saves: Math.round(insights.saved ?? 0),
          clicks: 0,
        },
      });

      insightsSaved++;
    }

    nextUrl = result.paging?.next;
  }

  return {
    accountId: account.id,
    username: account.username,
    importedPosts,
    insightsSaved,
    insightsUnavailable,
    syncedAt: new Date().toISOString(),
  };
}
