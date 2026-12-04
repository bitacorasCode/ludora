import type { ReactNode } from 'react';

import { PageTitle } from '@/components/typography';

type ThousandDockProps = {
  /** Shown at the bottom right. The page's real heading sits at the top for assistive technology. */
  title: string;
  children: ReactNode;
};

/** Keeps the viewer's seat, hand, and turn buttons at the bottom of the screen while the table scrolls. */
export function ThousandDock({ title, children }: ThousandDockProps) {
  return (
    <div className='sticky bottom-2 z-20 grid grid-cols-[minmax(0,1fr)_auto] items-end gap-x-3 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur-sm sm:gap-x-6 sm:px-5'>
      <div className='min-w-0'>{children}</div>
      <PageTitle aria-hidden className='text-xl sm:text-3xl'>{title}</PageTitle>
    </div>
  );
}
