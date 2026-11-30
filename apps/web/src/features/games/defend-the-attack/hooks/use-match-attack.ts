import {
  type DefendTheAttackTerritoryId,
  getCombatDiceCounts,
  type MatchAttackSelection,
  type MatchOpening,
  type MatchTerritory,
  MIN_ARMIES_TO_ATTACK,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

import type { useTerritorySelection } from './use-territory-selection';

type AttackPreviewSide = { memberId: string; diceCount: number };

export type AttackPreview = MatchAttackSelection & {
  attacker: AttackPreviewSide;
  defender: AttackPreviewSide;
};

type UseMatchAttackOptions = {
  opening: MatchOpening;
  memberId: string;
  isCombatTurn: boolean;
  isSubmitting: boolean;
  selection: ReturnType<typeof useTerritorySelection>;
  onConfirm: (selection: MatchAttackSelection, onResolved: () => void) => void;
};

function getPreview(origin: MatchTerritory, target: MatchTerritory): AttackPreview {
  const counts = getCombatDiceCounts(origin.armies, target.armies);

  return {
    fromTerritoryId: origin.territoryId,
    toTerritoryId: target.territoryId,
    attacker: { memberId: origin.memberId, diceCount: counts.attacker },
    defender: { memberId: target.memberId, diceCount: counts.defender },
  };
}

export function useMatchAttack({
  opening, memberId, isCombatTurn, isSubmitting, selection, onConfirm,
}: UseMatchAttackOptions) {
  const [selectedAttack, setSelectedAttack] = useState<MatchAttackSelection | null>(null);
  const origin = isCombatTurn ? opening.territories.find(
    (territory) => territory.territoryId === selection.selected
      && territory.memberId === memberId && territory.armies >= MIN_ARMIES_TO_ATTACK,
  ) : undefined;
  const targets = origin
    ? opening.territories.filter((territory) => selection.neighbors.has(territory.territoryId) && territory.memberId !== memberId)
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

    const owned = opening.territories.some((territory) => territory.territoryId === territoryId && territory.memberId === memberId);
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
