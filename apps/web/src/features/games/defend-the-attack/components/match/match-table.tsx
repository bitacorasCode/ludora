import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

import { MatchSeat, type MatchSeatPlayer } from './match-seat';

type MatchTableProps = {
  players: MatchSeatPlayer[];
  memberId: string;
  isExpanded: boolean;
  board: ReactNode;
  legend: ReactNode;
  viewerControls: ReactNode;
};

export function MatchTable({ players, memberId, isExpanded, board, legend, viewerControls }: MatchTableProps) {
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = players[viewerIndex];
  const opponents = viewer
    ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)]
    : players;
  const right = opponents[0];
  const left = opponents.at(-1);
  const farSide = opponents.slice(1, -1).reverse();

  return (
    <div className={cn(
      'grid min-w-0 gap-3 lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
      isExpanded && 'min-h-0 grid-rows-[auto_minmax(19rem,1fr)_auto_auto] gap-2',
    )}>
      <div className='flex min-w-0 flex-wrap justify-center gap-2 lg:contents'>
        {left && <div className='min-w-0 self-center lg:col-start-1 lg:row-start-2'><MatchSeat player={left} /></div>}
        {farSide.length > 0 && (
          <div className='contents lg:col-start-2 lg:row-start-1 lg:flex lg:justify-center lg:gap-4'>
            {farSide.map((player) => <MatchSeat key={player.memberId} player={player} />)}
          </div>
        )}
        {right && <div className='min-w-0 self-center lg:col-start-3 lg:row-start-2'><MatchSeat player={right} /></div>}
      </div>
      <div className='row-start-2 grid min-h-0 min-w-0 gap-3 lg:col-start-2'>{board}</div>
      {viewer && (
        <div className='row-start-3 justify-self-center lg:col-start-2'>
          <MatchSeat player={viewer} isViewer>{viewerControls}</MatchSeat>
        </div>
      )}
      <div className='row-start-4 min-w-0 lg:col-start-2'>{legend}</div>
    </div>
  );
}
