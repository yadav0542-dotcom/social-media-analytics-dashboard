import { Bell, CalendarDays } from 'lucide-react';
export function Header({ title, eyebrow }: { title: string; eyebrow: string }) {
  return <header className="sticky top-0 z-20 border-b border-line/80 bg-paper/95 backdrop-blur">
    <div className="flex min-h-[72px] items-center justify-between gap-3 px-4 py-3 sm:px-6 xl:px-9">
      <div className="min-w-0"><div className="text-[10px] font-bold uppercase tracking-[.16em] text-muted">{eyebrow}</div><h1 className="mt-0.5 truncate font-display text-lg font-extrabold text-ink">{title}</h1></div>
      <div className="flex shrink-0 items-center gap-2">
        <div className="hidden items-center gap-2 rounded-lg border border-line bg-white px-3 py-2 text-xs font-semibold text-slate-600 sm:flex"><CalendarDays size={15} className="text-muted" /> Last 30 days</div>
        <button aria-label="Notifications" className="relative rounded-lg border border-line bg-white p-2 text-muted transition hover:text-ink"><Bell size={17} /><span className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-coral" /></button>
      </div>
    </div>
  </header>;
}
