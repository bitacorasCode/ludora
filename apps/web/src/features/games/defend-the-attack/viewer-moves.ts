import type { DefendTheAttackTerritoryId } from '@ludora/contracts/games/defend-the-attack';

import type { BoardInteraction } from './hooks/board/use-board-interaction';
import type { useDefendTheAttackMatch } from './hooks/use-defend-the-attack-match';

type MatchMoves = ReturnType<typeof useDefendTheAttackMatch>['moves'];

type ViewerMoveContext = {
  board: Pick<BoardInteraction, 'selection' | 'movement' | 'undo'>;
  focusTerritory: (territoryId: DefendTheAttackTerritoryId | null) => void;
};

export type DefendTheAttackViewerMoves = ReturnType<typeof createViewerMoves>;

/** The viewer's moves as the buttons describe them, using what is selected or drafted on the board. */
export function createViewerMoves(moves: MatchMoves, { board, focusTerritory }: ViewerMoveContext) {
  const { selection, movement } = board;

  return {
    chooseColor: moves.chooseColor,
    rollOpeningDie: moves.rollOpeningDie,
    exchangeCards: moves.exchangeCards,
    startMovement: () => moves.startMovement(selection.clearSelection),
    /** Sends the armies moved this turn, or none when they ended where they started. */
    endTurn: () => moves.endTurn(movement.hasChanges ? movement.moves : []),
    /** Undoes the last drafted army and keeps focus on the territory being edited. */
    undoArmyChange() {
      board.undo();
      focusTerritory(selection.selected);
    },
  };
}
