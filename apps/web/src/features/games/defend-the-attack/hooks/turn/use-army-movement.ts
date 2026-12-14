import {
  type DefendTheAttackMatchView,
  type DefendTheAttackTerritoryId,
  getArmyMovementRoutes,
  getMovableArmyCount,
} from '@ludora/contracts/games/defend-the-attack';
import { useReducer } from 'react';

import type { useTerritorySelection } from '../board/use-territory-selection';
import { EMPTY_MOVES, reduceArmyMovement } from './army-movement-reducer';

const EMPTY_ROUTES = new Map<DefendTheAttackTerritoryId, readonly DefendTheAttackTerritoryId[]>();
const ARMIES_PER_CLICK = 1;

type ArmyMovementOptions = {
  match: DefendTheAttackMatchView;
  memberId: string;
  canMove: boolean;
  selection: ReturnType<typeof useTerritorySelection>;
  isSubmitting: boolean;
};

export function useArmyMovement({ match, memberId, canMove, selection, isSubmitting }: ArmyMovementOptions) {
  const [draft, dispatch] = useReducer(reduceArmyMovement, null);
  const current = canMove && draft?.revision === match.revision ? draft : null;
  const moves = current?.moves ?? EMPTY_MOVES;
  const territories = current?.territories ?? match.territories;
  const hasChanges = territories.some((territory, index) => territory.armies !== match.territories[index].armies);
  const origin = canMove ? territories.find(
    (territory) => territory.territoryId === selection.selected
      && territory.memberId === memberId && getMovableArmyCount(territory) > 0,
  ) : undefined;
  const originId = origin?.territoryId;
  const routes = originId ? getArmyMovementRoutes(match.territories, memberId, originId) : EMPTY_ROUTES;
  const lastMove = current?.showLastMove ? moves.at(-1) : undefined;
  const route = lastMove && lastMove.fromTerritoryId === originId ? routes.get(lastMove.toTerritoryId) ?? null : null;
  const board = { revision: match.revision, territories: match.territories, memberId };

  function selectTerritory(territoryId: DefendTheAttackTerritoryId) {
    if (isSubmitting || !territories.some((territory) => territory.territoryId === territoryId && territory.memberId === memberId)) return;

    if (originId && routes.has(territoryId)) {
      dispatch({
        type: 'move',
        ...board,
        move: { fromTerritoryId: originId, toTerritoryId: territoryId, armies: ARMIES_PER_CLICK },
      });
      return;
    }

    selectOrigin(territoryId);
  }

  function selectOrigin(territoryId: DefendTheAttackTerritoryId) {
    if (isSubmitting) return;

    dispatch({ type: 'clearRoute', revision: match.revision });
    selection.selectTerritory(territoryId);
  }

  function clearSelection() {
    dispatch({ type: 'clearRoute', revision: match.revision });
    selection.clearSelection();
  }

  function undo() {
    if (isSubmitting || !moves.length) return;

    dispatch({ type: 'undo', ...board });
  }

  const boardSelection = { ...selection, neighbors: new Set(routes.keys()), selectTerritory, clearSelection };

  return {
    territories, boardSelection, route, moves, hasChanges,
    hasOrigin: Boolean(origin), hasTargets: routes.size > 0,
    canUndo: moves.length > 0,
    selectOrigin, undo,
    /** Changes with each edit of the draft. It stays null until the first edit, so only edits tick, not the start of the step. */
    draftKey: current ? `${current.revision}:${moves.length}` : null,
  };
}
