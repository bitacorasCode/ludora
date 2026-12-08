import type { ReactNode } from 'react';

import { cn } from '@/lib/utils';

type MatchTableProps = {
  isExpanded: boolean;
  showTerritories: boolean;
  hasAttackReview: boolean;
  children: ReactNode;
};

function getGridRows(isExpanded: boolean, showTerritories: boolean) {
  if (showTerritories) return 'grid-rows-[[top]_auto_[opponents]_auto_[status]_auto_[board]_auto_[footer]_auto]';
  if (isExpanded) return 'grid-rows-[[top]_auto_[opponents]_auto_[board]_minmax(0,1fr)_[footer]_auto]';
  return 'grid-rows-[[top]_auto_[opponents]_auto_[board]_auto_[footer]_auto]';
}

/**
 * The table's grid: opponents around the board, the status over it, and the viewer's
 * seat below. Regions place themselves on the named rows. Expanding the board fills the
 * screen with the same regions. The `board` group exposes the table's state to them.
 */
export function MatchTable({ isExpanded, showTerritories, hasAttackReview, children }: MatchTableProps) {
  return (
    <div data-board-expanded={isExpanded || undefined} data-territory-view={showTerritories || undefined}
      data-attack-review={hasAttackReview || undefined}
      className={cn('group/board min-w-0', isExpanded && 'fixed inset-x-0 top-0 z-40 h-dvh')}>
      <div className={cn(
        'grid min-w-0 grid-cols-1 gap-3 [--attack-review-width:clamp(14rem,42vw,18rem)] lg:grid-cols-[minmax(6rem,1fr)_minmax(0,10fr)_minmax(6rem,1fr)]',
        getGridRows(isExpanded, showTerritories),
        isExpanded && 'pointer-events-none relative isolate h-full gap-2 px-2 pt-20 pb-2 sm:px-4 sm:pt-16 lg:pt-2',
      )}>
        {children}
      </div>
    </div>
  );
}
