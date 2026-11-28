import type { MediaType, PlatformType } from '@prisma/client';
import type { SocialPlatformAdapter } from './SocialPlatformAdapter';
import type { UnifiedPostPayload } from '../types';

export interface MockRawPost {
  id: string; text?: string; type?: MediaType; date?: string; url?: string; thumbnail?: string;
  impressions?: number; reach?: number; views?: number; likes?: number; comments?: number; shares?: number; saves?: number; clicks?: number;
}

export class MockAdapter implements SocialPlatformAdapter<MockRawPost> {
  constructor(private readonly platform: PlatformType = 'SIMULATED') {}
  normalizePost(raw: MockRawPost): UnifiedPostPayload {
    return {
      platformPostId: raw.id, platform: this.platform, caption: raw.text ?? null, mediaType: raw.type ?? 'OTHER',
      publishedAt: new Date(raw.date ?? Date.now()), permalink: raw.url ?? null, thumbnailUrl: raw.thumbnail ?? null,
      metrics: { impressions: raw.impressions ?? 0, reach: raw.reach ?? 0, views: raw.views ?? 0, likes: raw.likes ?? 0, comments: raw.comments ?? 0, shares: raw.shares ?? 0, saves: raw.saves ?? 0, clicks: raw.clicks ?? 0 },
    };
  }
}
