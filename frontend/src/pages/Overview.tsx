import { useCallback, useEffect, useState } from 'react';
import { Activity, ArrowRight, Eye, RefreshCw, Users, Video } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { PageWrapper } from '../components/layout/PageWrapper';
import { KPICard } from '../components/dashboard/KPICard';
import { AnalyticsChart, AudienceChart } from '../components/dashboard/AnalyticsChart';
import { TopPostsTable } from '../components/dashboard/TopPostsTable';
import { Badge } from '../components/common/Badge';
import { getOverview } from '../services/analytics';
import { compactNumber, percent } from '../utils/format';
import type { AnalyticsOverviewResponse } from '../types';

export function Overview() {
  const navigate = useNavigate();
  const [data, setData] = useState<AnalyticsOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [days, setDays] = useState(30);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await getOverview(undefined, days));
    } catch (issue) {
      console.error('Failed to load overview analytics:', issue);
      setError('We could not load your analytics. Check your connection and try again.');
    } finally {
      setLoading(false);
    }
  }, [days]);

  useEffect(() => { void loadOverview(); }, [loadOverview]);

  return <PageWrapper title="Overview" eyebrow="Your workspace">
    <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h2 className="font-display text-[24px] font-extrabold leading-tight text-ink sm:text-[27px]">Your audience, in focus.</h2>
        <p className="mt-1.5 text-sm text-muted">A clear view of how your content is moving.</p>
      </div>
      <div className="flex items-center gap-2">
        <Badge tone={error ? 'orange' : data ? 'green' : 'blue'}>{error ? 'Needs attention' : data ? 'Live data' : 'Loading'}</Badge>
        <label className="sr-only" htmlFor="overview-range">Analytics date range</label>
        <select id="overview-range" value={days} onChange={(event) => setDays(Number(event.target.value))} className="h-9 rounded-xl border border-line bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-700">
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>
    </div>

    {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
      <span>{error}</span><button type="button" onClick={() => void loadOverview()} className="inline-flex items-center gap-2 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-bold hover:bg-rose-100"><RefreshCw size={13} /> Retry</button>
    </div>}

    {loading && !data ? <div role="status" className="rounded-2xl border border-line bg-white p-8 text-sm text-muted">Loading your channel analytics…</div> : data ? <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
        <KPICard label="Total followers" value={compactNumber(data.totals.followers)} change={data.changes.followers} icon={<Users size={17} />} accent="mint" />
        <KPICard label="Reach" value={compactNumber(data.totals.reach)} change={data.changes.reach} icon={<Eye size={17} />} accent="blue" />
        <KPICard label="Engagement rate" value={percent(data.totals.engagementRate)} change={data.changes.engagementRate} icon={<Activity size={17} />} accent="coral" />
        <KPICard label="Published posts" value={String(data.totals.posts)} change={data.changes.posts} icon={<Video size={17} />} accent="yellow" />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 2xl:grid-cols-2">
        <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_rgba(27,39,33,.035)] sm:p-5">
          <div className="mb-2"><h3 className="font-display text-sm font-extrabold text-ink">Audience growth</h3><p className="mt-1 text-[11px] text-muted">Follower history across your connected channels</p></div>
          <AudienceChart trend={data.audienceTrend} />
        </section>
        <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_rgba(27,39,33,.035)] sm:p-5">
          <div className="mb-2"><h3 className="font-display text-sm font-extrabold text-ink">Content performance</h3><p className="mt-1 text-[11px] text-muted">Reach and interactions by publication date</p></div>
          <AnalyticsChart trend={data.trend} />
        </section>
      </div>

      <section className="mt-4 overflow-hidden rounded-2xl border border-line bg-white shadow-[0_3px_12px_rgba(27,39,33,.035)]">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-5">
          <div><h3 className="font-display text-sm font-extrabold text-ink">Top performing content</h3><p className="mt-1 text-[11px] text-muted">Ranked by engagement rate</p></div>
          <button type="button" onClick={() => navigate('/posts')} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-emerald-800 hover:bg-emerald-50">View content <ArrowRight size={14} /></button>
        </div>
        {data.topPosts.length ? <TopPostsTable posts={data.topPosts} /> : <div className="px-5 py-10 text-center text-sm text-muted">No posts are available for this period yet.</div>}
      </section>
    </> : !error ? <div className="rounded-2xl border border-line bg-white p-8 text-center text-sm text-muted">No analytics data is available yet. Connect a social channel to get started.</div> : null}
  </PageWrapper>;
}
