import type { ReactNode, Ref } from 'react';

import { MatchStatus } from '@/features/games/components/match';
import { cn } from '@/lib/utils';

type MatchStatusAreaProps = {
  statusRef: Ref<HTMLParagraphElement>;
  status: string;
  statusDetail?: string;
  isExpanded: boolean;
  showTerritories: boolean;
  /** Shown above the status: the dice of the latest attack and its result. */
  children: ReactNode;
};

/** The match status over the bottom of the board, with the latest attack above it. */
export function MatchStatusArea({ statusRef, status, statusDetail, isExpanded, showTerritories, children }: MatchStatusAreaProps) {
  return (
    <div className={cn(
      'pointer-events-none z-10 col-span-full flex w-[calc(100%-1rem)] flex-col items-center gap-2 self-end justify-self-center lg:col-span-1 lg:col-start-2',
      showTerritories ? 'row-[status]' : 'row-[board]',
      !isExpanded && !showTerritories && 'mb-2',
    )}>
      {children}
      <MatchStatus ref={statusRef} tabIndex={-1}
        className='short-landscape:group-data-[attack-review]/board:group-data-[board-expanded]/board:max-w-(--attack-review-width)'>
        <span className='block'>{status}</span>
        {statusDetail && <span className='block text-xs text-muted-foreground'>{statusDetail}</span>}
      </MatchStatus>
    </div>
  );
}
