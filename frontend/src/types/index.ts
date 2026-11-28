export type Role = 'ADMIN' | 'ANALYST' | 'VIEWER';
export type Platform = 'YOUTUBE' | 'INSTAGRAM' | 'SIMULATED';
export interface User { id: string; name: string; email: string; role: Role; }
export interface Account { id: string; platform: Platform; username: string; displayName?: string | null; avatarUrl?: string | null; _count?: { posts: number }; }
export interface PostMetric { impressions: number; reach: number; views: number; likes: number; comments: number; shares: number; saves: number; clicks: number; }
export interface Post { id: string; platformPostId: string; platform: Platform; caption: string | null; mediaType: string; publishedAt: string; permalink: string | null; thumbnailUrl: string | null; metrics?: PostMetric | null; engagementRate?: number; accountName?: string; }
export interface AnalyticsOverviewResponse {
  totals: { followers: number; reach: number; engagementRate: number; posts: number };
  changes: { followers: number; reach: number; engagementRate: number; posts: number };
  trend: Array<{ date: string; engagement: number; reach: number }>;
  audienceTrend: Array<{ date: string; followers: number }>;
  topPosts: Post[];
}
export interface AuthResponse { user: User; token: string; }
