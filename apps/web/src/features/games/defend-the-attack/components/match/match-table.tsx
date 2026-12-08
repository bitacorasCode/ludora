import './match-table.css';

import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type MatchTableProps = {
  isExpanded: boolean;
  showTerritories: boolean;
  hasAttackReview: boolean;
  children: ReactNode;
};

/**
 * The table's grid: opponents around the board, the status over it, and the viewer's
 * seat below. Expanding the board fills the screen with the same regions.
 */
export function MatchTable({ isExpanded, showTerritories, hasAttackReview, children }: MatchTableProps) {
  return (
    <div data-board-expanded={isExpanded || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <div data-expanded={isExpanded || undefined} data-territory-view={showTerritories || undefined}
        data-attack-review={hasAttackReview || undefined}
        className={cn(
          'defend-the-attack-table',
          'grid min-w-0 grid-cols-1 gap-3 lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
          isExpanded && 'pointer-events-none relative isolate h-full gap-2 px-2 pt-20 pb-2 sm:px-4 sm:pt-16 lg:pt-2',
        )}>
        {children}
      </div>
    </div>
  );
}
