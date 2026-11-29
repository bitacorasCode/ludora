import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { OpeningDie } from './opening-die';

export type MatchSeatPlayer = {
  memberId: string;
  name: string;
  color: string | null;
  colorName: string | null;
  roll: number | undefined;
};

type MatchSeatProps = {
  player: MatchSeatPlayer;
  isViewer?: boolean;
  inline?: boolean;
  children?: ReactNode;
};

export function MatchSeat({ player, isViewer = false, inline = false, children }: MatchSeatProps) {
  const die = player.roll === undefined ? null : <OpeningDie value={player.roll} />;

  return (
    <div className={cn('grid min-w-0 justify-items-center gap-2', inline && 'grid-flow-col items-center gap-1.5 max-lg:landscape:-order-1')}>
      <div className='flex min-w-0 max-w-36 items-center gap-1.5 rounded-full border border-border bg-card px-2 py-2 sm:gap-2 sm:px-3'>
        <span role={player.color ? 'img' : undefined} aria-label={player.colorName ?? undefined}
          className='size-3 shrink-0 rounded-full border border-foreground/20'
          style={{ backgroundColor: player.color ?? undefined }} />
        <span className='truncate text-xs font-medium sm:text-sm' title={player.name}>{player.name}</span>
      </div>
      <div className={cn(
        'flex min-h-10 items-center justify-center gap-2 group-data-[board-expanded]/board:empty:hidden',
        isViewer && 'order-first min-w-0 max-w-full flex-wrap [&_button]:pointer-events-auto',
      )}>
        {die}{children}
      </div>
    </div>
  );
}
