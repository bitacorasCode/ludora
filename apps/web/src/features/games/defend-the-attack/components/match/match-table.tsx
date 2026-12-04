import { type ReactNode, useState } from 'react';

import { MatchStatus } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { MatchSeat, type MatchSeatPlayer } from './match-seat';
import { OpeningSeatDie } from './opening-seat-die';

type MatchTableProps = {
  players: MatchSeatPlayer[];
  memberId: string;
  isExpanded: boolean;
  status: string;
  statusDetail?: string;
  board: ReactNode;
  attackTray: ReactNode;
  hasVisibleAttack: boolean;
  diceRoll: ReactNode;
  legend: ReactNode;
  missionControl: ReactNode;
  viewerControls: ReactNode;
  endTurnControl: ReactNode;
};

export function MatchTable({
  players, memberId, isExpanded, status, statusDetail, board, attackTray, hasVisibleAttack, diceRoll,
  legend, missionControl, viewerControls, endTurnControl,
}: MatchTableProps) {
  const viewerIndex = players.findIndex((player) => player.memberId === memberId);
  const viewer = players[viewerIndex];
  const viewerRoll = viewer?.roll;
  const [initialViewerRollRound] = useState(viewerRoll?.round);
  const opponents = viewer
    ? [...players.slice(viewerIndex + 1), ...players.slice(0, viewerIndex)]
    : players;
  const right = opponents[0];
  const left = opponents.at(-1);
  const farSide = opponents.slice(1, -1).reverse();
  const hasDockedAttack = hasVisibleAttack && !isExpanded;
  const hasEndTurnBelowBoard = !isExpanded && Boolean(endTurnControl);
  const viewerToolbar = (
    <>
      {viewerControls}
      {viewerRoll && (
        <OpeningSeatDie key={viewerRoll.round} value={viewerRoll.value}
          animate={viewerRoll.round !== initialViewerRollRound} eliminatedFromRoll={viewer.eliminatedFromRoll} />
      )}
    </>
  );

  return (
    <div className={cn(
      'grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
      isExpanded && 'pointer-events-none relative isolate h-full grid-rows-[auto_auto_minmax(0,1fr)_auto_auto] gap-2 px-2 pt-16 pb-2 sm:px-4 lg:pt-2 landscape:pt-2',
    )}>
      {attackTray}
      <div className={cn(
        'pointer-events-none z-10 col-span-full row-start-3 flex w-[calc(100%-1rem)] flex-col items-center gap-2 self-end justify-self-center lg:col-span-1 lg:col-start-2',
        !isExpanded && 'mb-2',
      )}>
        {diceRoll}
        <MatchStatus>
          <span className='block'>{status}</span>
          {statusDetail && <span className='block text-xs text-muted-foreground'>{statusDetail}</span>}
        </MatchStatus>
      </div>
      <div className={cn(
        'z-10 col-span-full row-start-2 grid min-w-0 grid-cols-2 justify-items-center gap-x-4 gap-y-2 sm:flex sm:flex-wrap sm:justify-center lg:contents',
        isExpanded && 'max-lg:landscape:me-48 max-lg:landscape:row-start-1',
      )}>
        {left && <div className='z-10 min-w-0 self-center lg:col-start-1 lg:row-start-3'><MatchSeat player={left} isSideSeat /></div>}
        {farSide.length > 0 && (
          <div className={cn(
            'z-10 contents lg:col-start-2 lg:flex lg:justify-center lg:gap-5 xl:gap-10',
            isExpanded
              ? 'lg:row-start-1 lg:max-w-[calc(100dvw-26rem)] lg:justify-self-center'
              : 'lg:row-start-2 lg:max-w-[calc(100%-23rem)] lg:items-end lg:justify-self-center',
          )}>
            {farSide.map((player) => <MatchSeat key={player.memberId} player={player} />)}
          </div>
        )}
        {right && <div className='z-10 min-w-0 self-center lg:col-start-3 lg:row-start-3'><MatchSeat player={right} isSideSeat /></div>}
      </div>
      <div className={isExpanded ? 'pointer-events-auto absolute inset-0' : 'col-start-1 row-start-3 grid min-w-0 lg:contents'}>
        {board}
      </div>
      {(viewer || endTurnControl || (isExpanded && missionControl)) && (
        <div className={cn(
          'z-10 col-span-full row-start-4 grid w-full min-w-0 gap-x-2',
          isExpanded ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)_minmax(0,1fr)] items-center' : 'items-start gap-y-2 lg:col-span-1 lg:col-start-2',
          hasEndTurnBelowBoard && 'lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]',
          hasDockedAttack && 'max-lg:row-start-5',
        )}>
          {isExpanded && viewer && (
            <div className='col-span-full row-start-1 mb-2 flex min-h-10 min-w-0 max-w-full items-center justify-self-center gap-2 [&_button]:pointer-events-auto'>
              {viewerToolbar}
            </div>
          )}
          {isExpanded && missionControl && (
            <div className='pointer-events-auto col-start-1 row-start-2 justify-self-start max-sm:row-start-3 max-sm:flex max-sm:min-h-9 max-sm:items-center'>
              {missionControl}
            </div>
          )}
          {endTurnControl && (
            <div className={cn(
              'min-w-0 max-w-full justify-self-end',
              isExpanded ? 'col-start-3 row-start-2 max-sm:row-start-3' : 'lg:col-start-3 lg:row-start-1',
            )}>{endTurnControl}</div>
          )}
          {viewer && (
            <div className={cn(
              'min-w-0 max-w-full justify-self-center',
              isExpanded && 'col-start-2 row-start-2 max-sm:col-span-full max-sm:col-start-1',
              hasEndTurnBelowBoard && 'lg:col-start-2 lg:row-start-1',
            )}>
              <MatchSeat player={viewer} isViewer>{isExpanded ? undefined : viewerToolbar}</MatchSeat>
            </div>
          )}
        </div>
      )}
      <div className={cn(
        'row-start-5 min-w-0',
        hasDockedAttack && 'max-lg:row-start-6',
        isExpanded ? 'z-10 col-span-full' : 'lg:col-start-2',
      )}>
        {!isExpanded && missionControl && <div className='fixed bottom-3 left-3 z-30'>{missionControl}</div>}
        <div className={isExpanded ? 'min-w-0 rounded-lg border border-border bg-card px-2 py-1.5 sm:px-3' : undefined}>
          {legend}
        </div>
      </div>
    </div>
  );
}
