import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { MatchSeat, type MatchSeatPlayer } from './match-seat';

type MatchTableProps = {
  players: MatchSeatPlayer[];
  memberId: string;
  isExpanded: boolean;
  isPlacingReinforcements: boolean;
  status: string;
  board: ReactNode;
  legend: ReactNode;
  missionControl: ReactNode;
  viewerControls: ReactNode;
};

export function MatchTable({
  players, memberId, isExpanded, isPlacingReinforcements, status, board, legend, missionControl, viewerControls,
}: MatchTableProps) {
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = players[viewerIndex];
  const opponents = viewer
    ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)]
    : players;
  const right = opponents[0];
  const left = opponents.at(-1);
  const farSide = opponents.slice(1, -1).reverse();
  const showStatusOnBoard = isExpanded || isPlacingReinforcements;

  return (
    <div className={cn(
      'grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
      isExpanded && 'pointer-events-none relative isolate h-full grid-rows-[auto_auto_minmax(0,1fr)_auto_auto] gap-2 px-2 pt-16 pb-2 sm:px-4 lg:pt-2 landscape:pt-2',
    )}>
      <p role='status' className={cn(
        'col-span-full justify-self-center text-center text-sm font-medium',
        showStatusOnBoard
          ? 'pointer-events-none z-10 row-start-3 max-w-[calc(100%-1rem)] self-end rounded-lg border border-border bg-card px-3 py-1.5 text-card-foreground lg:col-span-1 lg:col-start-2'
          : 'text-muted-foreground',
        showStatusOnBoard && !isExpanded && 'mb-2',
      )}>{status}</p>
      <div className={cn(
        'z-10 col-span-full row-start-2 flex min-w-0 flex-wrap justify-center gap-2 lg:contents',
        isExpanded && 'max-lg:landscape:me-48 max-lg:landscape:row-start-1',
      )}>
        {left && <div className='z-10 min-w-0 self-center lg:col-start-1 lg:row-start-3'><MatchSeat player={left} isSideSeat /></div>}
        {farSide.length > 0 && (
          <div className={cn(
            'z-10 contents lg:col-start-2 lg:flex lg:justify-center',
            isExpanded
              ? 'lg:row-start-1 lg:max-w-[calc(100dvw-26rem)] lg:justify-self-center lg:gap-2'
              : 'lg:row-start-2 lg:max-w-[calc(100%-23rem)] lg:items-end lg:justify-self-center lg:gap-4',
          )}>
            {farSide.map((player) => <MatchSeat key={player.memberId} player={player} />)}
          </div>
        )}
        {right && <div className='z-10 min-w-0 self-center lg:col-start-3 lg:row-start-3'><MatchSeat player={right} isSideSeat /></div>}
      </div>
      <div className={isExpanded ? 'pointer-events-auto absolute inset-0' : 'col-start-1 row-start-3 grid min-w-0 lg:contents'}>
        {board}
      </div>
      {viewer && (
        <div className='z-10 row-start-4 min-w-0 max-w-full justify-self-center lg:col-start-2'>
          <MatchSeat player={viewer}>{viewerControls}</MatchSeat>
        </div>
      )}
      <div className={cn(
        'row-start-5 min-w-0',
        isExpanded ? 'z-10 col-span-full flex flex-wrap items-end gap-2' : 'lg:col-start-2',
      )}>
        {missionControl && (
          <div className={isExpanded ? 'pointer-events-auto' : 'fixed bottom-3 left-3 z-30'}>{missionControl}</div>
        )}
        <div className={isExpanded ? 'min-w-0 flex-1 basis-80 rounded-lg border border-border bg-card px-2 py-1.5 sm:px-3' : undefined}>
          {legend}
        </div>
      </div>
    </div>
  );
}
