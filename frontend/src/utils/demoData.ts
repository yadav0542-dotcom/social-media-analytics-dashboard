import type { AnalyticsOverviewResponse, Post } from '../types';

const samples: Post[] = [
  { id: '1', platformPostId: 'p1', platform: 'INSTAGRAM', caption: 'The little details behind our spring collection.', mediaType: 'REEL', publishedAt: new Date(Date.now() - 86400000).toISOString(), permalink: '#', thumbnailUrl: null, metrics: { impressions: 42600, reach: 31200, views: 27400, likes: 2864, comments: 143, shares: 292, saves: 508, clicks: 0 }, engagementRate: 12.2, accountName: 'studio_north' },
  { id: '2', platformPostId: 'p2', platform: 'YOUTUBE', caption: 'A studio tour: how we make the work.', mediaType: 'VIDEO', publishedAt: new Date(Date.now() - 2 * 86400000).toISOString(), permalink: '#', thumbnailUrl: null, metrics: { impressions: 38100, reach: 29100, views: 21800, likes: 1920, comments: 214, shares: 0, saves: 0, clicks: 0 }, engagementRate: 7.3, accountName: 'Studio North' },
  { id: '3', platformPostId: 'p3', platform: 'INSTAGRAM', caption: 'A note from the people making it happen.', mediaType: 'CAROUSEL', publishedAt: new Date(Date.now() - 4 * 86400000).toISOString(), permalink: '#', thumbnailUrl: null, metrics: { impressions: 29400, reach: 22100, views: 0, likes: 1642, comments: 98, shares: 174, saves: 331, clicks: 0 }, engagementRate: 10.2, accountName: 'studio_north' },
  { id: '4', platformPostId: 'p4', platform: 'SIMULATED', caption: 'Three ideas we keep coming back to.', mediaType: 'IMAGE', publishedAt: new Date(Date.now() - 6 * 86400000).toISOString(), permalink: '#', thumbnailUrl: null, metrics: { impressions: 21300, reach: 16800, views: 0, likes: 1107, comments: 76, shares: 94, saves: 281, clicks: 0 }, engagementRate: 9.3, accountName: 'studio_north' },
];

export const demoOverview: AnalyticsOverviewResponse = {
  totals: { followers: 24800, reach: 386400, engagementRate: 8.7, posts: 42 },
  changes: { followers: 8.2, reach: 12.6, engagementRate: 2.4, posts: 18.3 },
  trend: Array.from({ length: 14 }, (_, index) => {
    const date = new Date(); date.setDate(date.getDate() - (13 - index));
    return { date: date.toISOString().slice(0, 10), reach: 18500 + Math.round(3500 * Math.sin(index / 2) + index * 580), engagement: 1280 + Math.round(370 * Math.sin(index / 2.1) + index * 38) };
  }),
  audienceTrend: [],
  topPosts: samples,
};
