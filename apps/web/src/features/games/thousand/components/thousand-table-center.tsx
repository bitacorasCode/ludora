import type { ReactNode } from 'react';

/** The middle of the table: the piles, and beside them the viewer's groups when there are any. */
export function ThousandTableCenter({ children }: { children: ReactNode }) {
  return (
    // The second column appears only when the viewer's area renders.
    <div className='grid items-start gap-4 lg:has-[>:nth-child(2)]:grid-cols-[auto_minmax(0,1fr)]'>
      {children}
    </div>
  );
}
