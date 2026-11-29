import {
  type DefendTheAttackTerritoryId,
  getInitialReinforcementCount,
  type MatchTerritory,
  type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

type PlacementDraft = ReadonlyMap<DefendTheAttackTerritoryId, number>;

function countPlaced(draft: PlacementDraft) {
  return [...draft.values()].reduce((total, armies) => total + armies, 0);
}

export function useInitialPlacement(
  territories: MatchTerritory[],
  activeMemberId: string | null,
  selected: DefendTheAttackTerritoryId | null,
  isSubmitting: boolean,
  submit: (placements: ReinforcementPlacement[]) => void,
) {
  const [draft, setDraft] = useState<PlacementDraft>(() => new Map());
  const targets = activeMemberId === null ? null : new Set(territories
    .filter(({ memberId }) => memberId === activeMemberId)
    .map(({ territoryId }) => territoryId));
  const territoryId = selected && targets?.has(selected) ? selected : null;
  const total = targets ? getInitialReinforcementCount(targets.size) : 0;
  const remaining = targets ? total - countPlaced(draft) : 0;
  const addedArmies = territoryId ? draft.get(territoryId) ?? 0 : 0;
  const displayedTerritories = targets && draft.size ? territories.map((territory) => ({
    ...territory,
    armies: territory.armies + (draft.get(territory.territoryId) ?? 0),
  })) : territories;

  function adjustArmies(target: DefendTheAttackTerritoryId | null, delta: 1 | -1) {
    if (!target || !targets?.has(target) || isSubmitting) return;

    setDraft((previous) => {
      const armies = (previous.get(target) ?? 0) + delta;

      if (armies < 0 || countPlaced(previous) + delta > total) return previous;

      const next = new Map(previous);

      if (armies) next.set(target, armies);
      else next.delete(target);

      return next;
    });
  }

  function confirm() {
    if (!targets || remaining !== 0 || isSubmitting) return;

    submit([...draft].map(([territoryId, armies]) => ({ territoryId, armies })));
  }

  return {
    displayedTerritories,
    targets,
    adjustArmies,
    controls: {
      territoryId, addedArmies, total, remaining, isSubmitting, confirm,
      addArmy: () => adjustArmies(territoryId, 1),
      removeArmy: () => adjustArmies(territoryId, -1),
    },
  };
}
