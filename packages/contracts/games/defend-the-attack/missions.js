import { INITIAL_TERRITORY_ARMIES } from './combat.js';

export const DEFEND_THE_ATTACK_MISSION_KIND = Object.freeze({
    continents: 'continents',
    elimination: 'elimination',
    territories: 'territories',
});

// A player who conquers the whole map wins even without completing their mission.
export const DEFEND_THE_ATTACK_VICTORY_KIND = Object.freeze({
    mission: 'mission',
    worldDomination: 'world-domination',
});

/** An elimination mission becomes a territory mission when its target is the player or is already out. */
export function getActiveMission(mission, memberId, territories) {
    if (mission.kind !== DEFEND_THE_ATTACK_MISSION_KIND.elimination) return mission;

    const isOwnColor = mission.targetMemberId === memberId;
    const targetEliminated = territories.length > 0 && territories.every((territory) => territory.memberId !== mission.targetMemberId);
    if (!isOwnColor && !targetEliminated) return mission;

    return {
        kind: DEFEND_THE_ATTACK_MISSION_KIND.territories,
        count: mission.fallbackTerritoryCount,
        minimumArmies: INITIAL_TERRITORY_ARMIES,
    };
}
