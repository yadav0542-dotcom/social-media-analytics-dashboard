import type { ReactNode } from 'react';
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'green' | 'orange' | 'blue' }) {
  const tones = { neutral: 'bg-slate-100 text-slate-600', green: 'bg-mint/20 text-green-800', orange: 'bg-orange-50 text-orange-700', blue: 'bg-sky-50 text-sky-700' };
  return <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-semibold ${tones[tone]}`}>{children}</span>;
}
