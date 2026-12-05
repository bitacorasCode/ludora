import {
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackTerritoryId,
  getRemainingReinforcements,
  type MatchOpening,
  type ReinforcementPlacement,
} from '@ludora/contracts/games/defend-the-attack';
import { useState } from 'react';

type PlacementDraft = { revision: number; territoryIds: readonly DefendTheAttackTerritoryId[] };
const EMPTY_PLACEMENTS: readonly DefendTheAttackTerritoryId[] = [];

function countPlacements(territoryIds: readonly DefendTheAttackTerritoryId[]) {
  const placedArmies = new Map<DefendTheAttackTerritoryId, number>();

  for (const territoryId of territoryIds) {
    placedArmies.set(territoryId, (placedArmies.get(territoryId) ?? 0) + 1);
  }

  return placedArmies;
}

export function useReinforcementPlacement(
  { territories, revision, reinforcements }: Pick<MatchOpening, 'territories' | 'revision' | 'reinforcements'>,
  activeMemberId: string | null,
  isSubmitting: boolean,
  submit: (placements: ReinforcementPlacement[]) => void,
) {
  const [draft, setDraft] = useState<PlacementDraft | null>(null);
  const territoryIds = draft?.revision === revision ? draft.territoryIds : EMPTY_PLACEMENTS;
  const owned = activeMemberId === null || !reinforcements ? null : territories
    .filter(({ memberId }) => memberId === activeMemberId)
    .map(({ territoryId }) => territoryId);
  const placedArmies = countPlacements(territoryIds);
  const pending = owned && reinforcements ? getRemainingReinforcements(reinforcements, placedArmies) : null;
  const total = reinforcements?.total ?? 0;
  const remaining = pending?.total ?? 0;
  const onlyContinentBonusesRemain = pending !== null && remaining > 0 && pending.sources[0].armies === 0;
  const targets = getPlacementTargets();

  const displayedTerritories = targets && territoryIds.length ? territories.map((territory) => ({
    ...territory,
    armies: territory.armies + (placedArmies.get(territory.territoryId) ?? 0),
  })) : territories;

  function getPlacementTargets() {
    if (!owned || !pending) return null;
    if (!onlyContinentBonusesRemain) return new Set(owned);

    const [, ...bonuses] = pending.sources;
    const eligible = new Set(bonuses.flatMap(({ continentId, armies }) => armies > 0 ? DEFEND_THE_ATTACK_CONTINENTS[continentId] : []));
    return new Set(owned.filter((territoryId) => eligible.has(territoryId) || placedArmies.has(territoryId)));
  }

  function editDraft(update: (current: readonly DefendTheAttackTerritoryId[]) => readonly DefendTheAttackTerritoryId[]) {
    if (!targets || isSubmitting) return;
    setDraft((previous) => {
      const current = previous?.revision === revision ? previous.territoryIds : EMPTY_PLACEMENTS;
      const next = update(current);
      return next === current ? previous : { revision, territoryIds: next };
    });
  }

  function adjustArmies(target: DefendTheAttackTerritoryId, delta: 1 | -1) {
    if (!targets?.has(target) || !reinforcements) return;

    editDraft((current) => {
      if (delta > 0) return canAddTo(current, target) ? [...current, target] : current;

      const lastPlacement = current.lastIndexOf(target);
      return lastPlacement < 0 ? current : current.toSpliced(lastPlacement, 1);
    });
  }

  function canAddTo(current: readonly DefendTheAttackTerritoryId[], target: DefendTheAttackTerritoryId) {
    if (!reinforcements || current.length >= total) return false;

    const { sources: [base] } = getRemainingReinforcements(reinforcements, countPlacements([...current, target]));
    return base.armies >= 0;
  }

  function canAdjust(target: DefendTheAttackTerritoryId, delta: 1 | -1) {
    if (isSubmitting || !targets?.has(target)) return false;
    return delta > 0 ? canAddTo(territoryIds, target) : placedArmies.has(target);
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
    canAdjust,
    total,
    remaining,
    remainingSources: pending?.sources,
    onlyContinentBonusesRemain,
    confirm,
    canUndo: territoryIds.length > 0,
    undo,
  };
}
