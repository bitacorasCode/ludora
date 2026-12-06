import type { ArmyMove } from '@ludora/contracts/games/defend-the-attack';

import type { useDefendTheAttackMatch } from './hooks/use-defend-the-attack-match';

type MatchMoves = ReturnType<typeof useDefendTheAttackMatch>['moves'];

type ViewerMoveContext = {
  clearSelection: () => void;
  /** The armies moved on the board this turn, or none when they ended where they started. */
  movement: { hasChanges: boolean; moves: readonly ArmyMove[] };
};

export type DefendTheAttackViewerMoves = ReturnType<typeof createViewerMoves>;

/** The viewer's moves as the buttons describe them, using what is selected or drafted on the board. */
export function createViewerMoves(moves: MatchMoves, { clearSelection, movement }: ViewerMoveContext) {
  return {
    chooseColor: moves.chooseColor,
    rollOpeningDie: moves.rollOpeningDie,
    startMovement: () => moves.startMovement(clearSelection),
    endTurn: () => moves.endTurn(movement.hasChanges ? movement.moves : []),
  };
}
