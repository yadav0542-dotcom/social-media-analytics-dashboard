import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { BarChart3, Instagram, LayoutDashboard, LogOut, Menu, Settings, Video, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const links = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/posts', label: 'Content Library', icon: BarChart3 },
  { to: '/platforms/instagram', label: 'Instagram', icon: Instagram },
  { to: '/platforms/youtube', label: 'YouTube', icon: Video },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export function Sidebar() {
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const contents = <><div className="mb-9 flex items-center gap-3 px-1"><div className="grid h-10 w-10 place-items-center rounded-xl bg-ink text-mint"><BarChart3 size={20} /></div><div><div className="font-display text-[15px] font-extrabold leading-tight">Fieldnotes</div><div className="text-[9px] font-semibold uppercase tracking-[.14em] text-muted">social analytics</div></div></div>
    <div className="mb-3 px-2 text-[10px] font-bold uppercase tracking-[.16em] text-muted">Workspace</div>
    <nav aria-label="Main navigation" className="space-y-1">{links.map(({ to, label, icon: Icon, end }) => <NavLink key={to} to={to} end={end} onClick={() => setOpen(false)} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${isActive ? 'bg-ink text-white shadow-sm' : 'text-slate-600 hover:bg-surface hover:text-ink'}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span></NavLink>)}</nav>
    <div className="mt-auto border-t border-line pt-4"><div className="flex items-center gap-3"><div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-mint text-xs font-bold text-ink">{user?.name?.slice(0, 1).toUpperCase() ?? 'U'}</div><div className="min-w-0 flex-1"><div className="truncate text-xs font-bold text-ink">{user?.name ?? 'Workspace'}</div><div className="truncate text-[11px] capitalize text-muted">{user?.role?.toLowerCase() ?? 'member'}</div></div><button aria-label="Sign out" title="Sign out" onClick={logout} className="rounded-lg p-2 text-muted transition hover:bg-surface hover:text-ink"><LogOut size={16} /></button></div></div></>;
  return <>
    <button className="fixed bottom-4 right-4 z-40 rounded-xl bg-ink p-3 text-white shadow-lg lg:hidden" aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={19} /> : <Menu size={19} />}</button>
    {open && <button aria-label="Close navigation overlay" className="fixed inset-0 z-30 bg-ink/35 lg:hidden" onClick={() => setOpen(false)} />}
    <aside className="hidden min-h-full flex-col border-r border-line bg-white px-4 py-6 lg:flex">{contents}</aside>
    <aside className={`fixed inset-y-0 left-0 z-40 flex w-[min(82vw,280px)] flex-col border-r border-line bg-white px-5 py-6 shadow-2xl transition-transform lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`}>{contents}</aside>
  </>;
}
