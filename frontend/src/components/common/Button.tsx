import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> { children: ReactNode; variant?: 'solid' | 'outline' | 'ghost'; }
export function Button({ children, variant = 'solid', className = '', ...props }: Props) {
  const style = variant === 'solid' ? 'bg-ink text-white hover:bg-ink/90' : variant === 'outline' ? 'border border-line bg-white text-ink hover:bg-surface' : 'text-muted hover:bg-surface';
  return <button className={`inline-flex min-h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${style} ${className}`} {...props}>{children}</button>;
}
