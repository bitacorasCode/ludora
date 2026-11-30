import {
  type DefendTheAttackTerritoryId,
  getReinforcementCount,
  type MatchOpening,
  type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

type PlacementDraft = { revision: number; territoryIds: readonly DefendTheAttackTerritoryId[] };
const EMPTY_PLACEMENTS: readonly DefendTheAttackTerritoryId[] = [];

export function useReinforcementPlacement(
  { territories, revision }: Pick<MatchOpening, 'territories' | 'revision'>,
  activeMemberId: string | null,
  isSubmitting: boolean,
  submit: (placements: ReinforcementPlacement[]) => void,
) {
  const [draft, setDraft] = useState<PlacementDraft | null>(null);
  const territoryIds = draft?.revision === revision ? draft.territoryIds : EMPTY_PLACEMENTS;
  const targets = activeMemberId === null ? null : new Set(territories
    .filter(({ memberId }) => memberId === activeMemberId)
    .map(({ territoryId }) => territoryId));
  const total = targets ? getReinforcementCount(targets.size) : 0;
  const remaining = targets ? total - territoryIds.length : 0;
  const placedArmies = new Map<DefendTheAttackTerritoryId, number>();

  for (const territory of territoryIds) {
    placedArmies.set(territory, (placedArmies.get(territory) ?? 0) + 1);
  }

  const displayedTerritories = targets && territoryIds.length ? territories.map((territory) => ({
    ...territory,
    armies: territory.armies + (placedArmies.get(territory.territoryId) ?? 0),
  })) : territories;

  function editDraft(update: (current: readonly DefendTheAttackTerritoryId[]) => readonly DefendTheAttackTerritoryId[]) {
    if (!targets || isSubmitting) return;
    setDraft((previous) => {
      const current = previous?.revision === revision ? previous.territoryIds : EMPTY_PLACEMENTS;
      const next = update(current);
      return next === current ? previous : { revision, territoryIds: next };
    });
  }

  function adjustArmies(target: DefendTheAttackTerritoryId, delta: 1 | -1) {
    if (!targets?.has(target)) return;

    editDraft((current) => {
      if (delta > 0) return current.length < total ? [...current, target] : current;

      const lastPlacement = current.lastIndexOf(target);
      return lastPlacement < 0 ? current : current.toSpliced(lastPlacement, 1);
    });
  }

  function undo() {
    editDraft((current) => current.length ? current.slice(0, -1) : current);
  }

  function confirm() {
    if (!targets || remaining !== 0 || isSubmitting) return;

    submit([...placedArmies].map(([territoryId, armies]) => ({ territoryId, armies })));
  }

  return {
    displayedTerritories,
    targets,
    adjustArmies,
    total,
    remaining,
    confirm,
    canUndo: territoryIds.length > 0,
    undo,
  };
}
