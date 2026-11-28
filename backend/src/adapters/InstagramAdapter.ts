import type { MediaType } from '@prisma/client';
import type { SocialPlatformAdapter } from './SocialPlatformAdapter';
import type { UnifiedPostPayload } from '../types';

interface InstagramRawMedia {
  id: string;
  caption?: string;
  media_type?: string;
  media_product_type?: string;
  timestamp?: string;
  permalink?: string;
  media_url?: string;
  like_count?: number;
  comments_count?: number;
  insights?: Record<string, number | undefined>;
}

export class InstagramAdapter implements SocialPlatformAdapter<InstagramRawMedia> {
  normalizePost(raw: InstagramRawMedia): UnifiedPostPayload {
    const productType = raw.media_product_type?.toUpperCase();
    const sourceType = raw.media_type?.toUpperCase();
    const mediaType: MediaType = productType === 'REELS' ? 'REEL' : sourceType === 'CAROUSEL_ALBUM' ? 'CAROUSEL' : sourceType === 'VIDEO' ? 'VIDEO' : 'IMAGE';
    const reach = Number(raw.insights?.reach ?? 0);
    const impressions = Number(raw.insights?.impressions ?? reach);
    return {
      platformPostId: raw.id,
      platform: 'INSTAGRAM',
      caption: raw.caption ?? null,
      mediaType,
      publishedAt: new Date(raw.timestamp ?? Date.now()),
      permalink: raw.permalink ?? null,
      thumbnailUrl: raw.media_url ?? null,
      metrics: { impressions, reach, views: Number(raw.insights?.views ?? 0), likes: Number(raw.like_count ?? 0), comments: Number(raw.comments_count ?? 0), shares: Number(raw.insights?.shares ?? 0), saves: Number(raw.insights?.saved ?? 0), clicks: Number(raw.insights?.profile_activity ?? 0) },
    };
  }
}
