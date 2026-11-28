import type { ReactNode } from 'react';
import { Header } from './Header';
import { Sidebar } from './Sidebar';
export function PageWrapper({ title, eyebrow, children }: { title: string; eyebrow: string; children: ReactNode }) {
  return <div className="min-h-screen bg-coral p-0 sm:p-3 lg:p-5">
    <div className="mx-auto grid min-h-screen max-w-[1680px] overflow-hidden rounded-none border-0 border-ink/70 bg-paper shadow-none sm:min-h-[calc(100vh-1.5rem)] sm:rounded-[24px] sm:border sm:shadow-[0_24px_70px_rgba(54,34,29,.2)] lg:min-h-[calc(100vh-2.5rem)] lg:grid-cols-[228px_minmax(0,1fr)]">
      <Sidebar />
      <div className="min-w-0">
        <Header title={title} eyebrow={eyebrow} />
        <main className="mx-auto max-w-[1440px] px-4 pb-8 pt-5 sm:px-6 sm:pb-10 sm:pt-7 xl:px-9">{children}</main>
      </div>
    </div>
  </div>;
}
