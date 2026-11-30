import {
  type DefendTheAttackTerritoryId,
  getInitialReinforcementCount,
  type MatchTerritory,
  type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

export function useInitialPlacement(
  territories: MatchTerritory[],
  activeMemberId: string | null,
  isSubmitting: boolean,
  submit: (placements: ReinforcementPlacement[]) => void,
) {
  const [draft, setDraft] = useState<DefendTheAttackTerritoryId[]>([]);
  const targets = activeMemberId === null ? null : new Set(territories
    .filter(({ memberId }) => memberId === activeMemberId)
    .map(({ territoryId }) => territoryId));
  const total = targets ? getInitialReinforcementCount(targets.size) : 0;
  const remaining = targets ? total - draft.length : 0;
  const placedArmies = new Map<DefendTheAttackTerritoryId, number>();

  for (const territory of draft) {
    placedArmies.set(territory, (placedArmies.get(territory) ?? 0) + 1);
  }

  const displayedTerritories = targets && draft.length ? territories.map((territory) => ({
    ...territory,
    armies: territory.armies + (placedArmies.get(territory.territoryId) ?? 0),
  })) : territories;

  function adjustArmies(target: DefendTheAttackTerritoryId, delta: 1 | -1) {
    if (!targets?.has(target) || isSubmitting) return;

    setDraft((previous) => {
      if (delta > 0) return previous.length < total ? [...previous, target] : previous;

      const lastPlacement = previous.lastIndexOf(target);
      return lastPlacement < 0 ? previous : previous.toSpliced(lastPlacement, 1);
    });
  }

  function undo() {
    if (!targets || isSubmitting) return;

    setDraft((previous) => previous.slice(0, -1));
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
    canUndo: draft.length > 0,
    undo,
  };
}
