import { Image, Instagram, Play, Video } from 'lucide-react';
import type { Post } from '../../types';
import { compactNumber, longDate, percent } from '../../utils/format';
import { Badge } from '../common/Badge';

function PlatformMark({ platform }: { platform: Post['platform'] }) {
  if (platform === 'INSTAGRAM') return <Instagram size={15} className="text-rose-600" />;
  if (platform === 'YOUTUBE') return <Video size={15} className="text-red-600" />;
  return <Play size={14} className="text-emerald-700" />;
}

export function TopPostsTable({ posts, detailed = false }: { posts: Post[]; detailed?: boolean }) {
  const rows = detailed ? posts : posts.slice(0, 5);
  const value = (metric: number | undefined, present: boolean) => present ? compactNumber(metric ?? 0) : '—';
  return <>
    <ul className="divide-y divide-line md:hidden">
      {rows.map((post, index) => <li key={post.id} className="px-4 py-4">
        <div className="flex min-w-0 items-start gap-3">
          <div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${index % 2 === 0 ? 'bg-mint/25' : 'bg-amber/20'}`}>{post.mediaType === 'VIDEO' || post.mediaType === 'REEL' || post.mediaType === 'SHORT' ? <Play size={15} className="text-ink" /> : <Image size={15} className="text-ink" />}</div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-xs font-semibold text-ink">{post.caption ?? 'Untitled post'}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[10px] text-muted"><span className="inline-flex items-center gap-1"><PlatformMark platform={post.platform} />{post.accountName ?? post.platform}</span><span>{longDate(post.publishedAt)}</span></div>
          </div>
          <Badge tone={post.platform === 'INSTAGRAM' ? 'orange' : 'neutral'}>{post.platform === 'YOUTUBE' ? 'YouTube' : post.platform === 'INSTAGRAM' ? 'Instagram' : 'Other'}</Badge>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 text-[10px]">
          <Metric label="Reach" value={value(post.metrics?.reach, Boolean(post.metrics))} />
          {detailed && <Metric label="Views" value={value(post.metrics?.views, Boolean(post.metrics))} />}
          {detailed && <Metric label="Likes" value={value(post.metrics?.likes, Boolean(post.metrics))} />}
          {detailed && <Metric label="Comments" value={value(post.metrics?.comments, Boolean(post.metrics))} />}
          {!detailed && <Metric label="Engagement" value={post.metrics ? compactNumber((post.metrics.likes ?? 0) + (post.metrics.comments ?? 0) + (post.metrics.shares ?? 0) + (post.metrics.saves ?? 0)) : '—'} />}
          <Metric label="Rate" value={post.engagementRate === undefined ? '—' : percent(post.engagementRate)} />
        </div>
      </li>)}
    </ul>
    <div className="hidden overflow-x-auto md:block">
      <table className="w-full border-collapse text-left">
        <thead><tr className="border-y border-line bg-paper text-[9px] font-bold uppercase tracking-[.1em] text-muted"><th className="py-3 pl-5 pr-3">Content</th><th className="px-3 py-3">Published</th><th className="px-3 py-3">Platform</th><th className="px-3 py-3 text-right">Reach</th>{detailed && <><th className="px-3 py-3 text-right">Views</th><th className="px-3 py-3 text-right">Likes</th><th className="px-3 py-3 text-right">Comments</th></>}<th className="py-3 pl-3 pr-5 text-right">Rate</th></tr></thead>
        <tbody>{rows.map((post, index) => <tr key={post.id} className="border-b border-line/80 last:border-0 hover:bg-paper/60">
          <td className="max-w-[360px] py-3 pl-5 pr-3"><div className="flex min-w-0 items-center gap-3"><div className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${index % 2 === 0 ? 'bg-mint/25' : 'bg-amber/20'}`}>{post.mediaType === 'VIDEO' || post.mediaType === 'REEL' || post.mediaType === 'SHORT' ? <Play size={15} className="text-ink" /> : <Image size={15} className="text-ink" />}</div><div className="truncate text-xs font-semibold text-ink">{post.caption ?? 'Untitled post'}</div></div></td>
          <td className="whitespace-nowrap px-3 py-3 text-[11px] text-slate-500">{longDate(post.publishedAt)}</td>
          <td className="whitespace-nowrap px-3 py-3"><span className="inline-flex items-center gap-1.5 text-[11px] text-slate-600"><PlatformMark platform={post.platform} />{post.platform === 'SIMULATED' ? 'Other' : post.platform === 'YOUTUBE' ? 'YouTube' : 'Instagram'}</span></td>
          <td className="px-3 py-3 text-right text-xs font-semibold text-ink">{value(post.metrics?.reach, Boolean(post.metrics))}</td>
          {detailed && <><td className="px-3 py-3 text-right text-xs text-ink">{value(post.metrics?.views, Boolean(post.metrics))}</td><td className="px-3 py-3 text-right text-xs text-ink">{value(post.metrics?.likes, Boolean(post.metrics))}</td><td className="px-3 py-3 text-right text-xs text-ink">{value(post.metrics?.comments, Boolean(post.metrics))}</td></>}
          <td className="py-3 pl-3 pr-5 text-right text-xs font-bold text-emerald-800">{post.engagementRate === undefined ? '—' : percent(post.engagementRate)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  </>;
}

function Metric({ label, value }: { label: string; value: string }) {
  return <div className="rounded-lg bg-paper px-2.5 py-2"><div className="text-muted">{label}</div><div className="mt-0.5 font-bold text-ink">{value}</div></div>;
}
