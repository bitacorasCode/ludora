import {
    INITIAL_TERRITORY_ARMIES,
    MATCH_MISSION_KIND,
    type MatchMission,
    type MatchOpeningPlayer,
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
        objective: replaceOwnColorMission(deck[index], memberId),
    }));
}

function replaceOwnColorMission(mission: MatchMission, memberId: string): MatchMission {
    if (mission.kind !== MATCH_MISSION_KIND.elimination || mission.targetMemberId !== memberId) return mission;

    return {
        kind: MATCH_MISSION_KIND.territories,
        count: mission.fallbackTerritoryCount,
        minimumArmies: INITIAL_TERRITORY_ARMIES,
    };
}
