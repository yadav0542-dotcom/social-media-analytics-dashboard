import type { ReactNode } from 'react';
import { X } from 'lucide-react';
export function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return <div className="fixed inset-0 z-50 grid place-items-center bg-ink/35 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}><section role="dialog" aria-modal="true" aria-label={title} className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl"><div className="mb-5 flex items-center justify-between"><h2 className="font-display text-lg font-bold">{title}</h2><button aria-label="Close" onClick={onClose} className="rounded p-1 text-muted hover:bg-surface"><X size={18} /></button></div>{children}</section></div>;
}
