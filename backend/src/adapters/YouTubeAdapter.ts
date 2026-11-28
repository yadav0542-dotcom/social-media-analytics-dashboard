import type { MediaType } from '@prisma/client';
import type { SocialPlatformAdapter } from './SocialPlatformAdapter';
import type { UnifiedPostPayload } from '../types';

interface YouTubeRawVideo {
  id: string;
  snippet?: { title?: string; description?: string; publishedAt?: string; thumbnails?: { high?: { url?: string }; medium?: { url?: string } } };
  statistics?: { viewCount?: string; likeCount?: string; commentCount?: string };
  contentDetails?: { duration?: string };
  url?: string;
}

export class YouTubeAdapter implements SocialPlatformAdapter<YouTubeRawVideo> {
  normalizePost(raw: YouTubeRawVideo): UnifiedPostPayload {
    const views = Number(raw.statistics?.viewCount ?? 0);
    return {
      platformPostId: raw.id,
      platform: 'YOUTUBE',
      caption: raw.snippet?.title ?? raw.snippet?.description ?? null,
      mediaType: 'VIDEO' as MediaType,
      publishedAt: new Date(raw.snippet?.publishedAt ?? Date.now()),
      permalink: raw.url ?? `https://www.youtube.com/watch?v=${encodeURIComponent(raw.id)}`,
      thumbnailUrl: raw.snippet?.thumbnails?.high?.url ?? raw.snippet?.thumbnails?.medium?.url ?? null,
      metrics: { impressions: views, reach: views, views, likes: Number(raw.statistics?.likeCount ?? 0), comments: Number(raw.statistics?.commentCount ?? 0), shares: 0, saves: 0, clicks: 0 },
    };
  }
}
