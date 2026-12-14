import {
  DEFEND_THE_ATTACK_CONTINENTS,
  type DefendTheAttackMatchView,
  type DefendTheAttackTerritoryId,
  getRemainingReinforcements,
  REINFORCEMENT_SOURCE,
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
  { territories, revision, reinforcements, lastExchange }: Pick<DefendTheAttackMatchView, 'territories' | 'revision' | 'reinforcements' | 'lastExchange'>,
  activeMemberId: string | null,
  isSubmitting: boolean,
  submit: (placements: ReinforcementPlacement[], onDone: () => void) => void,
) {
  const [draft, setDraft] = useState<PlacementDraft | null>(null);
  const [confirmedCount, setConfirmedCount] = useState(0);
  // Exchanging cards adds to the allocation without starting a new placement.
  const placementRevision = lastExchange?.revision === revision ? revision - 1 : revision;
  const isDraftCurrent = draft?.revision === placementRevision;
  const territoryIds = isDraftCurrent ? draft.territoryIds : EMPTY_PLACEMENTS;
  const owned = activeMemberId === null || !reinforcements ? null : territories
    .filter(({ memberId }) => memberId === activeMemberId)
    .map(({ territoryId }) => territoryId);
  const placedArmies = countPlacements(territoryIds);
  const pending = owned && reinforcements ? getRemainingReinforcements(reinforcements, placedArmies) : null;
  const total = reinforcements?.total ?? 0;
  const remaining = pending?.total ?? 0;
  const hasUnrestrictedArmies = pending?.sources.some(({ kind, armies }) => kind !== REINFORCEMENT_SOURCE.continent && armies > 0);
  const onlyContinentBonusesRemain = remaining > 0 && !hasUnrestrictedArmies;
  const targets = getPlacementTargets();

  const displayedTerritories = targets && territoryIds.length ? territories.map((territory) => ({
    ...territory,
    armies: territory.armies + (placedArmies.get(territory.territoryId) ?? 0),
  })) : territories;

  function getPlacementTargets() {
    if (!owned || !pending) return null;
    if (!onlyContinentBonusesRemain) return new Set(owned);

    const eligible = new Set(pending.sources.flatMap((source) =>
      source.kind === REINFORCEMENT_SOURCE.continent && source.armies > 0 ? DEFEND_THE_ATTACK_CONTINENTS[source.continentId] : []));
    return new Set(owned.filter((territoryId) => eligible.has(territoryId) || placedArmies.has(territoryId)));
  }

  function editDraft(update: (current: readonly DefendTheAttackTerritoryId[]) => readonly DefendTheAttackTerritoryId[]) {
    if (!targets || isSubmitting) return;
    setDraft((previous) => {
      const current = previous?.revision === placementRevision ? previous.territoryIds : EMPTY_PLACEMENTS;
      const next = update(current);
      return next === current ? previous : { revision: placementRevision, territoryIds: next };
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

    const { sources } = getRemainingReinforcements(reinforcements, countPlacements([...current, target]));
    return sources.every(({ armies }) => armies >= 0);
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

    submit([...placedArmies].map(([territoryId, armies]) => ({ territoryId, armies })), () => setConfirmedCount((count) => count + 1));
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
    /** Changes with each edit of the draft. It stays null until the first edit, so only edits tick, not the start of the step. */
    draftKey: isDraftCurrent ? `${placementRevision}:${territoryIds.length}` : null,
    /** Placements the server accepted while this screen was open. */
    confirmedCount,
  };
}
