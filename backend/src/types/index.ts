import type { MediaType, PlatformType, Role } from '@prisma/client';

export interface UnifiedPostPayload {
  platformPostId: string;
  platform: PlatformType;
  caption: string | null;
  mediaType: MediaType;
  publishedAt: Date;
  permalink: string | null;
  thumbnailUrl: string | null;
  metrics: {
    impressions: number;
    reach: number;
    views: number;
    likes: number;
    comments: number;
    shares: number;
    saves: number;
    clicks: number;
  };
}

export interface AnalyticsOverviewResponse {
  totals: { followers: number; reach: number; engagementRate: number; posts: number };
  changes: { followers: number; reach: number; engagementRate: number; posts: number };
  trend: Array<{ date: string; engagement: number; reach: number }>;
  audienceTrend: Array<{ date: string; followers: number }>;
  topPosts: Array<UnifiedPostPayload & { engagementRate: number; accountName: string }>;
}

export interface TimeframeQuery {
  from: Date;
  to: Date;
  platform?: PlatformType;
}

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: Role;
}

export interface JwtPayload extends AuthenticatedUser {
  iat?: number;
  exp?: number;
}
