import type { MatchOpeningRoll } from '@ludora/contracts/games/defend-the-attack';
import { useTranslations } from 'next-intl';

import { PlayerChip } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { OpeningSeatDie } from './opening-seat-die';

export type MatchSeatPlayer = {
  memberId: string;
  name: string;
  color: string | null;
  colorName: string | null;
  exchangeCount: number;
  roll: MatchOpeningRoll | undefined;
  eliminatedFromRoll: boolean;
  territoryCount: number | null;
};

type MatchSeatProps = {
  player: MatchSeatPlayer;
  position?: 'far' | 'side' | 'viewer';
  className?: string;
};

export function MatchSeat({ player, position = 'far', className }: MatchSeatProps) {
  const t = useTranslations('DefendTheAttack');
  const isViewer = position === 'viewer';
  const chipWidth = isViewer ? 'max-w-44 sm:max-w-56' : 'max-w-36';
  const isEliminated = player.territoryCount === 0;
  const territoryLabel = player.territoryCount === null ? null : t('territoryCount', { count: player.territoryCount });
  const colorMarker = (
    <span role={player.color ? 'img' : undefined} aria-label={player.colorName ?? undefined}
      className='size-3 shrink-0 rounded-full border border-foreground/20'
      style={{ backgroundColor: player.color ?? undefined }} />
  );

  return (
    <div className={cn('grid min-w-0 justify-items-center', className)}>
      <div className={cn(
        'flex min-w-0 max-w-full items-center justify-center gap-1.5',
        position === 'side' && 'lg:flex-col lg:gap-2',
      )}>
        <div className='grid min-w-0 max-w-full justify-items-center gap-1'>
          <PlayerChip name={player.name} size='compact' className={chipWidth} marker={colorMarker} />
          <div className='flex min-h-4 flex-wrap justify-center gap-x-1 gap-y-0.5 whitespace-nowrap text-xs text-muted-foreground tabular-nums'>
            {territoryLabel && (
              <span className={cn('rounded-full bg-card px-2', isEliminated && 'font-semibold text-card-foreground')}>
                {isEliminated ? t('elimination.label') : territoryLabel}
              </span>
            )}
            {territoryLabel && <span className='rounded-full bg-card px-2'>{t('cardExchange.count', { count: player.exchangeCount })}</span>}
          </div>
        </div>
        {!isViewer && (
          <div className='grid size-10 shrink-0 place-items-center'>
            <OpeningSeatDie roll={player.roll} playerName={player.name} eliminatedFromRoll={player.eliminatedFromRoll} />
          </div>
        )}
      </div>
    </div>
  );
}
