import type { ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';

export function KPICard({ label, value, change, icon, accent = 'mint' }: { label: string; value: string; change: number; icon: ReactNode; accent?: 'mint' | 'coral' | 'blue' | 'yellow' }) {
  const accents = { mint: 'bg-emerald-50 text-emerald-800', coral: 'bg-rose-50 text-rose-700', blue: 'bg-lavender/20 text-violet-800', yellow: 'bg-amber/20 text-amber-900' };
  const positive = change >= 0;
  return <section className="min-w-0 rounded-2xl border border-line bg-white p-4 shadow-[0_3px_12px_rgba(27,39,33,.035)] sm:p-[18px]"><div className="flex items-center justify-between gap-2"><span className="text-xs font-semibold text-muted">{label}</span><span className={`grid h-9 w-9 shrink-0 place-items-center rounded-xl ${accents[accent]}`}>{icon}</span></div><div className="mt-4 font-display text-[26px] font-extrabold leading-none tracking-[-.02em] text-ink">{value}</div><div className={`mt-3 inline-flex items-center gap-1 text-[10px] font-bold ${positive ? 'text-emerald-700' : 'text-rose-700'}`}>{positive ? <ArrowUpRight size={13} /> : <ArrowDownRight size={13} />}{Math.abs(change).toFixed(1)}% <span className="font-medium text-muted">vs prior period</span></div></section>;
}
