import {
    DEFEND_THE_ATTACK_CONTINENTS,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_MISSION_KIND,
    DEFEND_THE_ATTACK_VICTORY_KIND,
    type DefendTheAttackMission,
    type DefendTheAttackPlayer,
    type DefendTheAttackSharedState,
    type DefendTheAttackVictory,
    getActiveMission,
} from '@ludora/contracts/games/defend-the-attack';

import { shuffle } from '../../shared/shuffle.js';
import type { DefendTheAttackMatchState } from './match-state.js';

const REINFORCED_TERRITORY_COUNT = 18;
const MIN_ARMIES_PER_REINFORCED_TERRITORY = 2;
const ELIMINATION_FALLBACK_TERRITORY_COUNT = 24;

const BASE_MISSIONS: readonly DefendTheAttackMission[] = [
    {
        kind: DEFEND_THE_ATTACK_MISSION_KIND.territories,
        count: REINFORCED_TERRITORY_COUNT,
        minimumArmies: MIN_ARMIES_PER_REINFORCED_TERRITORY,
    },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['europe', 'south-america'], needsThirdContinent: true },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['europe', 'oceania'], needsThirdContinent: true },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['asia', 'africa'], needsThirdContinent: false },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['north-america', 'africa'], needsThirdContinent: false },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['north-america', 'oceania'], needsThirdContinent: false },
    { kind: DEFEND_THE_ATTACK_MISSION_KIND.continents, continents: ['asia', 'south-america'], needsThirdContinent: false },
];

export function dealMissions(players: readonly DefendTheAttackPlayer[]): Record<string, DefendTheAttackMission> {
    const eliminationMissions = players.flatMap<DefendTheAttackMission>(({ memberId, color }) => color === null ? [] : [{
        kind: DEFEND_THE_ATTACK_MISSION_KIND.elimination,
        targetMemberId: memberId,
        targetColor: color,
        fallbackTerritoryCount: ELIMINATION_FALLBACK_TERRITORY_COUNT,
    }]);
    const deck = shuffle([...BASE_MISSIONS, ...eliminationMissions]);

    return Object.fromEntries(players.map(({ memberId }, index) => [memberId, deck[index]]));
}

/**
 * Ends the match when a move completes the acting player's mission or the mission of the
 * player whose turn starts, or when an attack conquers the whole map. A completed mission
 * takes precedence, so the winning attack still announces it.
 */
export function applyVictory(previous: DefendTheAttackMatchState, next: DefendTheAttackMatchState, actorId: string): DefendTheAttackMatchState {
    const winner = findMissionWinner(previous, next, getMissionCandidates(previous, next, actorId))
        ?? findWorldDomination(next, actorId);
    if (!winner) return next;

    return { ...next, phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished, winner, reinforcements: null, turn: null };
}

function getMissionCandidates(previous: DefendTheAttackSharedState, next: DefendTheAttackSharedState, actorId: string) {
    // Missions are checked once turns start, including the move that ends the last turn.
    if (next.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.turns && next.phase !== DEFEND_THE_ATTACK_MATCH_PHASE.finished) return [];

    const previousTurnMemberId = previous.turn?.memberId;
    const nextTurnMemberId = next.turn?.memberId;
    const actorHadTurn = previousTurnMemberId === actorId;
    const territoriesChanged = previous.territories !== next.territories;
    const turnAdvanced = nextTurnMemberId !== previousTurnMemberId;

    const candidates: string[] = [];
    if (actorHadTurn && territoriesChanged) candidates.push(actorId);
    if (nextTurnMemberId && turnAdvanced) candidates.push(nextTurnMemberId);

    return candidates;
}

function findMissionWinner(
    previous: DefendTheAttackSharedState, next: DefendTheAttackMatchState, candidates: readonly string[],
): DefendTheAttackVictory | null {
    const { lastAttack } = next;
    const resolvedAttack = lastAttack?.revision === next.revision ? lastAttack : null;
    const defenderWasEliminated = resolvedAttack?.conquered === true
        && next.territories.every(({ memberId }) => memberId !== resolvedAttack.defender.memberId);
    const eliminatedDefenderId = defenderWasEliminated ? resolvedAttack.defender.memberId : null;

    for (const memberId of candidates) {
        const assignedMission = next.missions[memberId];
        if (!assignedMission) continue;

        // An attack may complete an elimination mission before its fallback applies.
        const activeMission = getActiveMission(assignedMission, memberId, previous.territories);
        const eliminatedByCandidateId = resolvedAttack?.attacker.memberId === memberId ? eliminatedDefenderId : null;
        if (!isMissionComplete(next, memberId, activeMission, eliminatedByCandidateId)) continue;

        return {
            kind: DEFEND_THE_ATTACK_VICTORY_KIND.mission,
            memberId,
            mission: activeMission,
            attackRevision: resolvedAttack?.revision ?? null,
        };
    }

    return null;
}

function findWorldDomination({ lastAttack, revision, territories }: DefendTheAttackSharedState, actorId: string): DefendTheAttackVictory | null {
    const conqueredNow = lastAttack?.revision === revision && lastAttack.conquered;
    if (!conqueredNow || !territories.every(({ memberId }) => memberId === actorId)) return null;

    return { kind: DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination, memberId: actorId, attackRevision: lastAttack.revision };
}

function isMissionComplete(
    state: DefendTheAttackSharedState, memberId: string, mission: DefendTheAttackMission, eliminatedMemberId: string | null,
) {
    const ownedTerritories = state.territories.filter((territory) => territory.memberId === memberId);

    switch (mission.kind) {
        case DEFEND_THE_ATTACK_MISSION_KIND.territories: {
            const qualifyingTerritoryCount = ownedTerritories.filter(({ armies }) => armies >= mission.minimumArmies).length;
            return qualifyingTerritoryCount >= mission.count;
        }
        case DEFEND_THE_ATTACK_MISSION_KIND.continents: {
            const ownedIds = new Set(ownedTerritories.map(({ territoryId }) => territoryId));
            const ownedContinents = Object.entries(DEFEND_THE_ATTACK_CONTINENTS)
                .filter(([, territories]) => territories.every((territory) => ownedIds.has(territory)))
                .map(([continent]) => continent);
            const ownsRequiredContinents = mission.continents.every((continent) => ownedContinents.includes(continent));
            const ownsExtraContinent = ownedContinents.length > mission.continents.length;
            return ownsRequiredContinents && (!mission.needsThirdContinent || ownsExtraContinent);
        }
        case DEFEND_THE_ATTACK_MISSION_KIND.elimination:
            return eliminatedMemberId === mission.targetMemberId;
    }
}
