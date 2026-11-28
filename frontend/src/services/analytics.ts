import { api } from './api';
import type { Account, AnalyticsOverviewResponse, Platform, Post } from '../types';

export async function getOverview(platform?: Platform, days = 30): Promise<AnalyticsOverviewResponse> {
  const to = new Date();
  const from = new Date(to.getTime() - (days - 1) * 24 * 60 * 60 * 1000);
  return (await api.get<AnalyticsOverviewResponse>('/analytics/overview', {
    params: { ...(platform ? { platform } : {}), from: from.toISOString(), to: to.toISOString() },
  })).data;
}
export async function getAccounts(): Promise<Account[]> { return (await api.get<{ accounts: Account[] }>('/accounts')).data.accounts; }
export async function getPosts(platform?: Platform): Promise<Post[]> { return (await api.get<{ posts: Post[] }>('/posts', { params: { ...(platform ? { platform } : {}) } })).data.posts; }
