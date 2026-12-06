import type { BoardTerritory } from './combat.js';
import type { DefendTheAttackContinentId, DefendTheAttackTerritoryId } from './map.js';

export function getReinforcementCount(territoryCount: number): number;
export const CONTINENT_REINFORCEMENTS: Readonly<Record<DefendTheAttackContinentId, number>>;
export const REINFORCEMENT_SOURCE: Readonly<{ cardExchange: 'cardExchange'; continent: 'continent'; territories: 'territories' }>;

type SupplementaryReinforcementSource =
    | { kind: typeof REINFORCEMENT_SOURCE.cardExchange; armies: number }
    | { kind: typeof REINFORCEMENT_SOURCE.continent; continentId: DefendTheAttackContinentId; armies: number };

export type ReinforcementAllocation = {
    total: number;
    sources: [
        { kind: typeof REINFORCEMENT_SOURCE.territories; armies: number },
        ...SupplementaryReinforcementSource[],
    ];
};

export type ReinforcementPlacement = Pick<BoardTerritory, 'territoryId' | 'armies'>;

export function getReinforcementAllocation(
    territories: readonly BoardTerritory[], memberId: string, options?: { includeContinentBonuses?: boolean },
): ReinforcementAllocation;
export function getRemainingReinforcements(
    allocation: ReinforcementAllocation, additions: ReadonlyMap<DefendTheAttackTerritoryId, number>,
): ReinforcementAllocation;
