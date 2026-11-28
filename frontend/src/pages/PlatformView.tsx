import { useCallback, useEffect, useState } from 'react';
import { Activity, Eye, RefreshCw, Users, Video } from 'lucide-react';
import { useParams } from 'react-router-dom';
import { PageWrapper } from '../components/layout/PageWrapper';
import { KPICard } from '../components/dashboard/KPICard';
import { AnalyticsChart, AudienceChart } from '../components/dashboard/AnalyticsChart';
import { TopPostsTable } from '../components/dashboard/TopPostsTable';
import { getOverview } from '../services/analytics';
import { api } from '../services/api';
import { compactNumber, percent } from '../utils/format';
import type { AnalyticsOverviewResponse, Platform } from '../types';

export function PlatformView() {
  const { platform = 'instagram' } = useParams();
  const selected: Platform = platform.toLowerCase() === 'youtube' ? 'YOUTUBE' : 'INSTAGRAM';
  const title = selected === 'INSTAGRAM' ? 'Instagram' : 'YouTube';
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState('');
  const [syncMessage, setSyncMessage] = useState('');

  const loadAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await getOverview(selected);
      setData(result);
      return true;
    } catch (issue) {
      console.error(`Failed to load ${title} analytics:`, issue);
      setError(`Unable to load ${title} analytics. Check your connection and try again.`);
      return false;
    } finally {
      setLoading(false);
    }
  }, [selected, title]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');
    getOverview(selected).then((result) => {
      if (!cancelled) setData(result);
    }).catch((issue: unknown) => {
      console.error(`Failed to load ${title} analytics:`, issue);
      if (!cancelled) setError(`Unable to load ${title} analytics. Check your connection and try again.`);
    }).finally(() => {
      if (!cancelled) setLoading(false);
    });
    return () => { cancelled = true; };
  }, [selected, title]);

  const handleSync = async () => {
    if (selected !== 'YOUTUBE') return;
    setSyncing(true);
    setSyncMessage('');
    setError('');
    try {
      await api.post('/accounts/youtube/sync');
      if (await loadAnalytics()) setSyncMessage('YouTube data synced successfully.');
    } catch (issue) {
      console.error('YouTube sync failed:', issue);
      setError('YouTube sync failed. Check the backend terminal and try again.');
    } finally {
      setSyncing(false);
    }
  };

  return <PageWrapper title={title} eyebrow="Channel performance">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div><h2 className="font-display text-[24px] font-extrabold leading-tight text-ink sm:text-[27px]">{title} at a glance.</h2><p className="mt-1.5 text-sm text-muted">Performance and content for your {title} channel.</p></div>
      {selected === 'YOUTUBE' && <button type="button" onClick={handleSync} disabled={syncing || loading} className="inline-flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-50"><RefreshCw size={15} className={syncing ? 'animate-spin' : ''} />{syncing ? 'Syncing…' : 'Sync YouTube'}</button>}
    </div>

    {syncMessage && <p className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status">{syncMessage}</p>}
    {error && <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800" role="alert">{error}<button type="button" onClick={() => void loadAnalytics()} className="rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold hover:bg-rose-100">Retry</button></div>}

    {loading && !data ? <div role="status" className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">Loading {title} analytics…</div> : data ? <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <KPICard label="Followers" value={compactNumber(data.totals.followers)} change={data.changes.followers} icon={<Users size={17} />} accent="mint" />
        <KPICard label="Reach" value={compactNumber(data.totals.reach)} change={data.changes.reach} icon={<Eye size={17} />} accent="blue" />
        <KPICard label="Engagement rate" value={percent(data.totals.engagementRate)} change={data.changes.engagementRate} icon={<Activity size={17} />} accent="coral" />
        <KPICard label="Published posts" value={String(data.totals.posts)} change={data.changes.posts} icon={<Video size={17} />} accent="yellow" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_rgba(27,39,33,.035)] sm:p-5"><div className="mb-2"><h3 className="font-display text-sm font-extrabold text-ink">Audience growth</h3><p className="mt-1 text-[11px] text-muted">Follower history for {title}</p></div><AudienceChart trend={data.audienceTrend} /></section>
        <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_rgba(27,39,33,.035)] sm:p-5"><div className="mb-2"><h3 className="font-display text-sm font-extrabold text-ink">Content performance</h3><p className="mt-1 text-[11px] text-muted">Reach and interactions by publication date</p></div><AnalyticsChart trend={data.trend} /></section>
      </div>
      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_3px_12px_rgba(27,39,33,.035)]">
        <div className="px-4 py-4 sm:px-5"><h3 className="font-display text-sm font-extrabold text-ink">Top content</h3><p className="mt-1 text-[11px] text-muted">Ranked by engagement rate</p></div>
        {data.topPosts.length ? <TopPostsTable posts={data.topPosts} /> : <div className="px-5 py-10 text-center text-sm text-muted">No {title} content is available for this period yet.</div>}
      </section>
    </> : !error ? <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">No {title} analytics data is available yet. Connect the channel to get started.</div> : null}
  </PageWrapper>;
}
