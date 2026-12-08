import type { CardExchange } from '@ludora/contracts/games/defend-the-attack';
import type { RefObject } from 'react';

import { cn } from '@/lib/utils';

import type { BoardInteraction } from '../../hooks/use-board-interaction';
import type { MatchBoardView } from '../../hooks/use-match-board-view';
import { BoardViewport } from '../board-viewport';
import { ContinentBonuses } from '../continent-bonuses';
import { BoardMap } from '../map/board-map';
import type { BoardArtwork } from '../map/board-map-config';
import { TerritoryView } from '../territories/territory-view';
import type { MatchSeatPlayer } from './match-seat';

type MatchBoardProps = {
  view: Pick<MatchBoardView, 'isExpanded' | 'showTerritories' | 'toggleBoard' | 'viewTerritories' | 'viewMap'>;
  boardRef: RefObject<SVGSVGElement | null>;
  territorySelectRef: RefObject<HTMLSelectElement | null>;
  mapViewTriggerRef: RefObject<HTMLButtonElement | null>;
  board: BoardInteraction;
  artwork: BoardArtwork;
  memberId: string;
  players: readonly MatchSeatPlayer[];
  playerColors: Readonly<Record<string, string>>;
  exchange: CardExchange | null;
};

/** The map, or the accessible territory list, with the continent bonuses beside it. */
export function MatchBoard({
  view, boardRef, territorySelectRef, mapViewTriggerRef, board, artwork, memberId, players, playerColors, exchange,
}: MatchBoardProps) {
  const { isExpanded, showTerritories, toggleBoard, viewTerritories, viewMap } = view;
  const bonuses = <ContinentBonuses artwork={artwork.continents} />;

  if (showTerritories) {
    return (
      <div className='col-span-full col-start-1 row-[board] grid min-w-0 lg:col-span-1 lg:col-start-2'>
        <TerritoryView territories={board.territories} players={players} memberId={memberId} turn={board.territoryTurn}
          territorySelect={territorySelectRef} onShowMap={viewMap} bonuses={bonuses} />
      </div>
    );
  }

  const { width, height } = artwork.frame;

  return (
    <>
      <div className={isExpanded ? 'pointer-events-auto absolute inset-0' : 'col-start-1 row-[board] grid min-w-0 lg:contents'}>
        <BoardViewport aspectRatio={width / height} isExpanded={isExpanded} onToggleExpand={toggleBoard}
          onViewTerritories={viewTerritories} viewTrigger={mapViewTriggerRef} bonuses={isExpanded ? undefined : bonuses}>
          <BoardMap ref={boardRef} artwork={artwork} territories={board.territories} playerColors={playerColors}
            selection={board.selection} reinforcementTargets={board.placement.targets} attack={board.feedback.highlightedAttack}
            exchange={exchange} movementRoute={board.movementRoute} onAdjustArmies={board.placement.adjustArmies} />
        </BoardViewport>
      </div>
      {isExpanded && (
        <div className={cn(
          'pointer-events-none z-10 col-span-full row-[board] mb-15 self-end justify-self-start text-defend-board-accent defend-board-halo lg:mb-2',
          'max-lg:group-data-[attack-review]/board:mb-0 max-lg:group-data-[attack-review]/board:self-start',
          'short-landscape:group-data-[attack-review]/board:max-w-[calc((100%_-_var(--attack-review-width))/2_-_0.75rem)]',
        )}>
          {bonuses}
        </div>
      )}
    </>
  );
}
