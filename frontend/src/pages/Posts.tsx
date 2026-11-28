import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertCircle, Instagram, RefreshCw, Search } from 'lucide-react';
import { PageWrapper } from '../components/layout/PageWrapper';
import { TopPostsTable } from '../components/dashboard/TopPostsTable';
import { getPosts } from '../services/analytics';
import { api } from '../services/api';
import type { Platform, Post } from '../types';

export function Posts() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<'ALL' | Platform>('ALL');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadPosts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setPosts(await getPosts());
      return true;
    } catch (issue) {
      console.error('Failed to load content library:', issue);
      setError('Could not load your content. Check your connection and try again.');
      return false;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void loadPosts(); }, [loadPosts]);

  const visiblePosts = useMemo(() => posts.filter((post) => {
    const matchesPlatform = platform === 'ALL' || post.platform === platform;
    const searchable = `${post.caption ?? ''} ${post.accountName ?? ''} ${post.mediaType} ${post.platform}`.toLowerCase();
    return matchesPlatform && searchable.includes(query.trim().toLowerCase());
  }), [platform, posts, query]);

  async function syncInstagram() {
    setSyncing(true);
    setNotice('');
    setError('');
    try {
      const response = await api.post<{ success: boolean; importedPosts: number }>('/accounts/instagram/sync');
      if (await loadPosts()) setNotice(`Instagram sync completed. ${response.data.importedPosts} posts processed.`);
    } catch (issue) {
      console.error('Instagram sync failed:', issue);
      setError('Instagram sync failed. Check the backend terminal and try again.');
    } finally {
      setSyncing(false);
    }
  }

  return <PageWrapper title="Content library" eyebrow="Publishing">
    <div className="mb-5">
      <h2 className="font-display text-[24px] font-extrabold leading-tight text-ink sm:text-[27px]">Content performance.</h2>
      <p className="mt-1.5 text-sm text-muted">Search and compare published content across your channels.</p>
    </div>
    <section className="overflow-hidden rounded-2xl border border-line bg-white shadow-[0_3px_12px_rgba(27,39,33,.035)]">
      <div className="flex flex-col gap-4 border-b border-line px-4 py-4 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
        <div><h3 className="font-display text-sm font-extrabold text-ink">Published posts</h3><p className="mt-1 text-[11px] text-muted">{loading ? 'Loading your content…' : `${visiblePosts.length} of ${posts.length} posts shown`}</p></div>
        <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
          <label className="relative min-w-0 flex-1 sm:w-56 lg:flex-none"><span className="sr-only">Search content</span><Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search content" className="h-10 w-full rounded-xl border border-line bg-white pl-9 pr-3 text-xs outline-none placeholder:text-muted focus:border-emerald-700" /></label>
          <label><span className="sr-only">Filter by platform</span><select value={platform} onChange={(event) => setPlatform(event.target.value as 'ALL' | Platform)} className="h-10 w-full rounded-xl border border-line bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-emerald-700 sm:w-36"><option value="ALL">All platforms</option><option value="INSTAGRAM">Instagram</option><option value="YOUTUBE">YouTube</option></select></label>
          <button type="button" onClick={syncInstagram} disabled={syncing || loading} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-ink px-4 text-xs font-semibold text-white transition hover:bg-emerald-950 disabled:cursor-not-allowed disabled:opacity-60">
            {syncing ? <RefreshCw size={15} className="animate-spin" /> : <Instagram size={15} />}
            {syncing ? 'Syncing Instagram…' : 'Sync Instagram'}
          </button>
        </div>
      </div>
      {notice && <p role="status" className="border-b border-emerald-100 bg-emerald-50 px-5 py-3 text-sm text-emerald-800">{notice}</p>}
      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 border-b border-rose-100 bg-rose-50 px-5 py-3 text-sm text-rose-800"><span className="inline-flex items-center gap-2"><AlertCircle size={16} />{error}</span><button type="button" onClick={() => void loadPosts()} className="font-bold underline">Retry</button></div>}
      {loading && !posts.length ? <div role="status" className="px-5 py-12 text-center text-sm text-muted">Loading posts…</div>
        : visiblePosts.length ? <TopPostsTable posts={visiblePosts} detailed />
          : !error && <div className="px-5 py-12 text-center text-sm text-muted">{posts.length ? 'No posts match these filters.' : 'No content has been synced yet. Connect Instagram or YouTube to get started.'}</div>}
    </section>
  </PageWrapper>;
}
