import './match-table.css';

import type { MatchAttackResult } from '@ludora/contracts/games/defend-the-attack';
import type { ReactNode } from 'react';

import { MatchStatus } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

import { MatchAttackTray } from './combat/match-attack-tray';
import { MatchOpponents } from './match-opponents';
import type { MatchSeatPlayer } from './match-seat';
import { getMatchSeats } from './match-seats';
import { MatchViewerFooter } from './match-viewer-footer';

type MatchTableProps = {
  players: MatchSeatPlayer[];
  memberId: string;
  isExpanded: boolean;
  showTerritories: boolean;
  status: string;
  statusDetail?: string;
  board: ReactNode;
  reviewedAttack: MatchAttackResult | null;
  onDismissAttackReview: () => void;
  diceRoll: ReactNode;
  expandedBonuses: ReactNode;
  viewerTools: ReactNode;
  viewerControls: ReactNode;
  endTurnControl: ReactNode;
};

export function MatchTable({
  players, memberId, isExpanded, showTerritories, status, statusDetail, board, reviewedAttack, onDismissAttackReview,
  diceRoll, expandedBonuses, viewerTools, viewerControls, endTurnControl,
}: MatchTableProps) {
  const { viewer, opponents } = getMatchSeats(players, memberId);
  const isAttackDocked = !isExpanded && reviewedAttack !== null;
  const tableClasses = cn(
    'defend-the-attack-table',
    'grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
    isExpanded && 'pointer-events-none relative isolate h-full gap-2 px-2 pt-20 pb-2 sm:px-4 sm:pt-16 lg:pt-2',
  );
  const statusClasses = cn(
    'match-table-status',
    'pointer-events-none z-10 col-span-full flex w-[calc(100%-1rem)] flex-col items-center gap-2 self-end justify-self-center lg:col-span-1 lg:col-start-2',
    !isExpanded && !showTerritories && 'mb-2',
  );
  const boardClasses = cn('match-table-board col-start-1 grid min-w-0', showTerritories ? 'col-span-full lg:col-start-2 lg:col-span-1' : 'lg:contents');

  return (
    <div className={tableClasses} data-expanded={isExpanded || undefined}
      data-territory-view={showTerritories || undefined} data-attack-docked={isAttackDocked || undefined}>
      <MatchAttackTray attack={reviewedAttack} memberId={memberId} players={players} isExpanded={isExpanded}
        className='match-table-attack-review' onDismiss={onDismissAttackReview} />
      <MatchOpponents {...opponents} isExpanded={isExpanded} />
      <div className={statusClasses}>
        {diceRoll}
        <MatchStatus>
          <span className='block'>{status}</span>
          {statusDetail && <span className='block text-xs text-muted-foreground'>{statusDetail}</span>}
        </MatchStatus>
      </div>
      <div className={isExpanded ? 'pointer-events-auto absolute inset-0' : boardClasses}>{board}</div>
      {expandedBonuses && <div className='match-table-bonuses pointer-events-none z-10 self-end justify-self-start'>{expandedBonuses}</div>}
      <MatchViewerFooter viewer={viewer} tools={viewerTools} controls={viewerControls} endTurnControl={endTurnControl} />
    </div>
  );
}
