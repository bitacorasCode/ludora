import type { MatchOpeningRoll } from '@ludora/contracts/games/defend-the-attack';
import { type ReactNode, useState } from 'react';

import { cn } from '@/lib/utils';

import { OpeningSeatDie } from './opening-seat-die';

export type MatchSeatPlayer = {
  memberId: string;
  name: string;
  color: string | null;
  colorName: string | null;
  roll: MatchOpeningRoll | undefined;
  eliminatedFromRoll: boolean;
};

type MatchSeatProps = {
  player: MatchSeatPlayer;
  isSideSeat?: boolean;
  children?: ReactNode;
};

export function MatchSeat({ player, isSideSeat = false, children }: MatchSeatProps) {
  const [initialRollRound] = useState(player.roll?.round);
  const die = player.roll && (
    <OpeningSeatDie key={player.roll.round} value={player.roll.value}
      animate={player.roll.round !== initialRollRound} eliminatedFromRoll={player.eliminatedFromRoll} />
  );

  return (
    <div className='grid min-w-0 justify-items-center gap-2'>
      {children && <div className='min-w-0 max-w-full [&_button]:pointer-events-auto'>{children}</div>}
      <div className={cn(
        'flex min-w-0 max-w-full items-center justify-center gap-1.5',
        isSideSeat && 'lg:flex-col lg:gap-2',
      )}>
        <div className='flex min-w-0 max-w-36 items-center gap-1.5 rounded-full border border-border bg-card px-2 py-2 sm:gap-2 sm:px-3'>
          <span role={player.color ? 'img' : undefined} aria-label={player.colorName ?? undefined}
            className='size-3 shrink-0 rounded-full border border-foreground/20'
            style={{ backgroundColor: player.color ?? undefined }} />
          <span className='truncate text-xs font-medium sm:text-sm' title={player.name}>{player.name}</span>
        </div>
        <div className={cn(
          'flex min-h-10 shrink-0 items-center justify-center group-data-[board-expanded]/board:empty:hidden',
          isSideSeat ? 'max-lg:empty:hidden' : 'empty:hidden',
        )}>{die}</div>
      </div>
    </div>
  );
}
