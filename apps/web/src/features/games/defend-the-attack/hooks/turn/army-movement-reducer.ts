import { applyArmyMoves, type ArmyMove, type DefendTheAttackMatchView } from '@ludora/contracts/games/defend-the-attack';

export const EMPTY_MOVES: readonly ArmyMove[] = [];

type MovementDraft = {
  revision: number;
  moves: readonly ArmyMove[];
  territories: DefendTheAttackMatchView['territories'];
  showLastMove: boolean;
};

type MovementBoard = { revision: number; territories: DefendTheAttackMatchView['territories']; memberId: string };

type MovementAction =
  | { type: 'clearRoute'; revision: number }
  | (MovementBoard & ({ type: 'move'; move: ArmyMove } | { type: 'undo' }));

export function reduceArmyMovement(draft: MovementDraft | null, action: MovementAction): MovementDraft | null {
  if (draft && action.revision < draft.revision) return draft;

  const current = draft?.revision === action.revision ? draft : null;
  if (action.type === 'clearRoute') {
    return current?.showLastMove ? { ...current, showLastMove: false } : draft;
  }

  const previousMoves = current?.moves ?? EMPTY_MOVES;
  if (action.type === 'undo' && !previousMoves.length) return draft;

  const moves = action.type === 'move' ? [...previousMoves, action.move] : previousMoves.slice(0, -1);
  const territories = applyArmyMoves(action.territories, action.memberId, moves);
  if (!territories) return draft;

  return { revision: action.revision, moves, territories, showLastMove: action.type === 'move' };
}
