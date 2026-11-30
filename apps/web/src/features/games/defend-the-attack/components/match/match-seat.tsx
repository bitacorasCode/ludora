import type { MatchOpeningRoll } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';
import { type ReactNode, useState } from 'react';

import { PlayerChip } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { OpeningSeatDie } from './opening-seat-die';

export type MatchSeatPlayer = {
  memberId: string;
  name: string;
  color: string | null;
  colorName: string | null;
  roll: MatchOpeningRoll | undefined;
  eliminatedFromRoll: boolean;
  territoryCount: number | null;
};

type MatchSeatProps = {
  player: MatchSeatPlayer;
  isSideSeat?: boolean;
  isViewer?: boolean;
  children?: ReactNode;
};

export function MatchSeat({ player, isSideSeat = false, isViewer = false, children }: MatchSeatProps) {
  const t = useTranslations('DefendTheAttack');
  const [initialRollRound] = useState(player.roll?.round);
  const die = player.roll && (
    <OpeningSeatDie key={player.roll.round} value={player.roll.value}
      animate={player.roll.round !== initialRollRound} eliminatedFromRoll={player.eliminatedFromRoll} />
  );
  const territoryLabel = player.territoryCount === null ? null : t('territoryCount', { count: player.territoryCount });

  return (
    <div className='grid min-w-0 justify-items-center gap-2'>
      {children && <div className='min-w-0 max-w-full [&_button]:pointer-events-auto'>{children}</div>}
      <div className={cn(
        'flex min-w-0 max-w-full items-center justify-center gap-1.5',
        isSideSeat && 'lg:flex-col lg:gap-2',
      )}>
        <div className='grid min-w-0 max-w-full justify-items-center gap-1'>
          <PlayerChip name={player.name} size='compact' className={isViewer ? 'max-w-44 sm:max-w-56' : 'max-w-36'} marker={(
            <span role={player.color ? 'img' : undefined} aria-label={player.colorName ?? undefined}
              className='size-3 shrink-0 rounded-full border border-foreground/20'
              style={{ backgroundColor: player.color ?? undefined }} />
          )}>
            {isViewer && territoryLabel && (
              <span className='shrink-0 border-s ps-1.5 tabular-nums' title={territoryLabel}>
                <span aria-hidden='true'>{player.territoryCount}</span>
                <span className='sr-only'>{territoryLabel}</span>
              </span>
            )}
          </PlayerChip>
          {!isViewer && territoryLabel && (
            <span className='whitespace-nowrap rounded-full bg-card px-2 text-xs text-muted-foreground tabular-nums'>{territoryLabel}</span>
          )}
        </div>
        <div className={cn(
          'flex min-h-10 shrink-0 items-center justify-center group-data-[board-expanded]/board:empty:hidden',
          isSideSeat ? 'max-lg:empty:hidden' : 'empty:hidden',
        )}>{die}</div>
      </div>
    </div>
  );
}
