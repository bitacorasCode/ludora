import {
  applyArmyMoves,
  type DefendTheAttackTerritoryId,
  getArmyMovementRoutes,
  getMovableArmyCount,
  type MatchArmyMove,
  type MatchOpening,
  type MatchTerritoryPair,
} from '@ludora/contracts/games/defend-the-attack';
import { useMemo, useState } from 'react';

import type { useTerritorySelection } from './use-territory-selection';

const EMPTY_MOVES: readonly MatchArmyMove[] = [];
const EMPTY_ROUTES = new Map<DefendTheAttackTerritoryId, readonly DefendTheAttackTerritoryId[]>();
const ARMIES_PER_CLICK = 1;

type ArmyMovementOptions = {
  opening: MatchOpening;
  memberId: string;
  canMove: boolean;
  selection: ReturnType<typeof useTerritorySelection>;
  isSubmitting: boolean;
};

export function useArmyMovement({ opening, memberId, canMove, selection, isSubmitting }: ArmyMovementOptions) {
  const [draft, setDraft] = useState<{ revision: number; moves: readonly MatchArmyMove[] } | null>(null);
  const [selectedPair, setSelectedPair] = useState<MatchTerritoryPair | null>(null);
  const moves = canMove && draft?.revision === opening.revision ? draft.moves : EMPTY_MOVES;
  const territories = useMemo(
    () => applyArmyMoves(opening.territories, memberId, moves) ?? opening.territories,
    [opening.territories, memberId, moves],
  );
  const hasChanges = territories.some((territory, index) => territory.armies !== opening.territories[index].armies);
  const origin = canMove ? territories.find(
    (territory) => territory.territoryId === selection.selected
      && territory.memberId === memberId && getMovableArmyCount(territory) > 0,
  ) : undefined;
  const originId = origin?.territoryId;
  const routes = originId ? getArmyMovementRoutes(opening.territories, memberId, originId) : EMPTY_ROUTES;
  const route = selectedPair && selectedPair.fromTerritoryId === originId ? routes.get(selectedPair.toTerritoryId) ?? null : null;

  function selectTerritory(territoryId: DefendTheAttackTerritoryId) {
    if (isSubmitting || !territories.some((territory) => territory.territoryId === territoryId && territory.memberId === memberId)) return;

    if (originId && routes.has(territoryId)) {
      const pair = { fromTerritoryId: originId, toTerritoryId: territoryId };

      setDraft({ revision: opening.revision, moves: [...moves, { ...pair, armies: ARMIES_PER_CLICK }] });
      setSelectedPair(pair);
      return;
    }

    setSelectedPair(null);
    selection.selectTerritory(territoryId);
  }

  function clearSelection() {
    setSelectedPair(null);
    selection.clearSelection();
  }

  function undo() {
    if (isSubmitting || !moves.length) return;

    setDraft({ revision: opening.revision, moves: moves.slice(0, -1) });
    setSelectedPair(null);
  }

  const boardSelection = { ...selection, neighbors: new Set(routes.keys()), selectTerritory, clearSelection };

  return {
    territories, boardSelection, route, moves, hasChanges,
    hasOrigin: Boolean(origin), hasTargets: routes.size > 0,
    canUndo: moves.length > 0,
    undo,
  };
}
