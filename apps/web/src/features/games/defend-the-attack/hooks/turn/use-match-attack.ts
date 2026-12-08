import {
  type AttackSelection,
  type BoardTerritory,
  type DefendTheAttackMatchView,
  type DefendTheAttackTerritoryId,
  getCombatDiceCounts,
  MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

import type { useTerritorySelection } from '../board/use-territory-selection';

type AttackPreviewSide = { memberId: string; diceCount: number };

export type AttackPreview = AttackSelection & {
  attacker: AttackPreviewSide;
  defender: AttackPreviewSide;
};

type UseMatchAttackOptions = {
  match: DefendTheAttackMatchView;
  memberId: string;
  isCombatTurn: boolean;
  isSubmitting: boolean;
  selection: ReturnType<typeof useTerritorySelection>;
  onConfirm: (selection: AttackSelection, onResolved: () => void) => void;
};

function getPreview(origin: BoardTerritory, target: BoardTerritory): AttackPreview {
  const counts = getCombatDiceCounts(origin.armies, target.armies);

  return {
    fromTerritoryId: origin.territoryId,
    toTerritoryId: target.territoryId,
    attacker: { memberId: origin.memberId, diceCount: counts.attacker },
    defender: { memberId: target.memberId, diceCount: counts.defender },
  };
}

export function useMatchAttack({
  match, memberId, isCombatTurn, isSubmitting, selection, onConfirm,
}: UseMatchAttackOptions) {
  const [selectedAttack, setSelectedAttack] = useState<AttackSelection | null>(null);
  const origin = isCombatTurn ? match.territories.find(
    (territory) => territory.territoryId === selection.selected
      && territory.memberId === memberId && territory.armies >= MIN_ARMIES_TO_ATTACK,
  ) : undefined;
  const targets = origin
    ? match.territories.filter((territory) => selection.neighbors.has(territory.territoryId) && territory.memberId !== memberId)
    : [];
  const target = selectedAttack?.fromTerritoryId === origin?.territoryId
    ? targets.find((territory) => territory.territoryId === selectedAttack?.toTerritoryId)
    : undefined;
  const preview = origin && target ? getPreview(origin, target) : null;

  function selectTerritory(territoryId: DefendTheAttackTerritoryId) {
    if (origin && targets.some((territory) => territory.territoryId === territoryId)) {
      setSelectedAttack({ fromTerritoryId: origin.territoryId, toTerritoryId: territoryId });
      return;
    }

    const owned = match.territories.some((territory) => territory.territoryId === territoryId && territory.memberId === memberId);
    if (!owned) return;

    setSelectedAttack(null);
    selection.selectTerritory(territoryId);
  }

  function clearSelection() {
    setSelectedAttack(null);
    selection.clearSelection();
  }

  function dismissDialog() {
    if (isSubmitting) return;

    setSelectedAttack(null);
  }

  function confirmAttack() {
    if (!preview || isSubmitting) return;

    const { fromTerritoryId, toTerritoryId } = preview;
    onConfirm({ fromTerritoryId, toTerritoryId }, () => setSelectedAttack(null));
  }

  const boardSelection = isCombatTurn
    ? { ...selection, neighbors: new Set(targets.map(({ territoryId }) => territoryId)), selectTerritory, clearSelection }
    : selection;

  return {
    boardSelection, preview, hasOrigin: Boolean(origin),
    hasTargets: targets.length > 0, confirmAttack, dismissDialog,
  };
}
