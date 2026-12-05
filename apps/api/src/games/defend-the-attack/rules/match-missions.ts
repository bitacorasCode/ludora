import {
    DEFEND_THE_ATTACK_CONTINENTS,
    getActiveMatchMission,
    MATCH_MISSION_KIND,
    type MatchMission,
    type MatchOpening,
    type MatchOpeningPlayer,
    type MatchVictory,
} from '@ludora/contracts/games/defend-the-attack';

import { shuffle } from '../../shared/shuffle.js';

const REINFORCED_TERRITORY_COUNT = 18;
const MIN_ARMIES_PER_REINFORCED_TERRITORY = 2;
const ELIMINATION_FALLBACK_TERRITORY_COUNT = 24;

const BASE_MISSIONS: readonly MatchMission[] = [
    {
        kind: MATCH_MISSION_KIND.territories,
        count: REINFORCED_TERRITORY_COUNT,
        minimumArmies: MIN_ARMIES_PER_REINFORCED_TERRITORY,
    },
    { kind: MATCH_MISSION_KIND.continents, continents: ['europe', 'south-america'], needsThirdContinent: true },
    { kind: MATCH_MISSION_KIND.continents, continents: ['europe', 'oceania'], needsThirdContinent: true },
    { kind: MATCH_MISSION_KIND.continents, continents: ['asia', 'africa'], needsThirdContinent: false },
    { kind: MATCH_MISSION_KIND.continents, continents: ['north-america', 'africa'], needsThirdContinent: false },
    { kind: MATCH_MISSION_KIND.continents, continents: ['north-america', 'oceania'], needsThirdContinent: false },
    { kind: MATCH_MISSION_KIND.continents, continents: ['asia', 'south-america'], needsThirdContinent: false },
];

export function dealMatchMissions(players: MatchOpeningPlayer[]) {
    const eliminationMissions = players.flatMap<MatchMission>(({ memberId, color }) => color === null ? [] : [{
        kind: MATCH_MISSION_KIND.elimination,
        targetMemberId: memberId,
        targetColor: color,
        fallbackTerritoryCount: ELIMINATION_FALLBACK_TERRITORY_COUNT,
    }]);
    const deck = shuffle([...BASE_MISSIONS, ...eliminationMissions]);

    return players.map(({ memberId }, index) => ({
        memberId,
        objective: deck[index],
    }));
}

export type AssignedMission = { memberId: string; objective: MatchMission };

export function getMissionCandidates(previous: MatchOpening, next: MatchOpening, actorId: string) {
    if (!next.combat) return [];

    const previousTurnMemberId = previous.combat?.turnMemberId;
    const nextTurnMemberId = next.combat.turnMemberId;
    const actorHadTurn = previousTurnMemberId === actorId;
    const territoriesChanged = previous.territories !== next.territories;
    const turnAdvanced = nextTurnMemberId !== previousTurnMemberId;

    const candidates: string[] = [];
    if (actorHadTurn && territoriesChanged) candidates.push(actorId);
    if (nextTurnMemberId && turnAdvanced) candidates.push(nextTurnMemberId);

    return candidates;
}

export function findMissionWinner(
    previous: MatchOpening, next: MatchOpening, candidates: readonly string[], missions: readonly AssignedMission[],
): MatchVictory | null {
    const lastAttack = next.combat?.lastAttack;
    const attackWasJustResolved = lastAttack?.revision === next.revision;
    const resolvedAttack = attackWasJustResolved ? lastAttack : null;
    const attackerConqueredTerritory = resolvedAttack?.conquered === true;
    const defenderWasEliminated = attackerConqueredTerritory
        && next.territories.every(({ memberId }) => memberId !== resolvedAttack.defender.memberId);
    const eliminatedDefenderId = defenderWasEliminated ? resolvedAttack.defender.memberId : null;
    const missionByMemberId = new Map(missions.map(({ memberId, objective }) => [memberId, objective]));

    for (const memberId of candidates) {
        const assignedMission = missionByMemberId.get(memberId);
        if (!assignedMission) continue;

        // An attack may complete an elimination mission before its fallback applies.
        const activeMission = getActiveMatchMission(assignedMission, memberId, previous.territories);
        const candidateMadeAttack = resolvedAttack?.attacker.memberId === memberId;
        const eliminatedByCandidateId = candidateMadeAttack ? eliminatedDefenderId : null;
        const missionCompleted = isMissionComplete(next, memberId, activeMission, eliminatedByCandidateId);
        if (!missionCompleted) continue;

        return { memberId, mission: activeMission, attackRevision: resolvedAttack?.revision ?? null };
    }

    return null;
}

function isMissionComplete(state: MatchOpening, memberId: string, mission: MatchMission, eliminatedMemberId: string | null) {
    const ownedTerritories = state.territories.filter((territory) => territory.memberId === memberId);

    switch (mission.kind) {
        case MATCH_MISSION_KIND.territories: {
            const qualifyingTerritoryCount = ownedTerritories.filter(({ armies }) => armies >= mission.minimumArmies).length;
            return qualifyingTerritoryCount >= mission.count;
        }
        case MATCH_MISSION_KIND.continents: {
            const ownedIds = new Set(ownedTerritories.map(({ territoryId }) => territoryId));
            const ownedContinents = Object.entries(DEFEND_THE_ATTACK_CONTINENTS)
                .filter(([, territories]) => territories.every((territory) => ownedIds.has(territory)))
                .map(([continent]) => continent);
            const ownsRequiredContinents = mission.continents.every((continent) => ownedContinents.includes(continent));
            const ownsExtraContinent = ownedContinents.length > mission.continents.length;
            return ownsRequiredContinents && (!mission.needsThirdContinent || ownsExtraContinent);
        }
        case MATCH_MISSION_KIND.elimination:
            return eliminatedMemberId === mission.targetMemberId;
    }
}
