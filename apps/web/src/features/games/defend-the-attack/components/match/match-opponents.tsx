import { cn } from '@/lib/utils';

import { MatchSeat } from './match-seat';
import type { getMatchSeats } from './match-seats';

type MatchOpponentsProps = ReturnType<typeof getMatchSeats>['opponents'] & { isExpanded: boolean };

export function MatchOpponents({ left, farSide, right, isExpanded }: MatchOpponentsProps) {
  const opponentClasses = cn(
    'match-table-opponents',
    'z-10 col-span-full grid min-w-0 grid-cols-2 justify-items-center gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:justify-center lg:contents',
    isExpanded && 'max-lg:landscape:me-48',
  );
  const farSideClasses = cn(
    'match-table-far-side',
    'z-10 contents lg:col-start-2 lg:flex lg:justify-center lg:justify-self-center lg:gap-5 xl:gap-10',
    isExpanded ? 'lg:max-w-[calc(100dvw-26rem)]' : 'lg:max-w-[calc(100%-23rem)] lg:items-end',
  );
  const sideClasses = 'match-table-side-seat z-10 min-w-0 self-center';

  return (
    <div className={opponentClasses}>
      {left && <MatchSeat player={left} position='side' className={cn(sideClasses, 'lg:col-start-1')} />}
      {farSide.length > 0 && (
        <div className={farSideClasses}>
          {farSide.map((player) => <MatchSeat key={player.memberId} player={player} />)}
        </div>
      )}
      {right && <MatchSeat player={right} position='side' className={cn(sideClasses, 'lg:col-start-3')} />}
    </div>
  );
}
