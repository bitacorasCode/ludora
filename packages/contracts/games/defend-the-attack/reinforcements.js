import { DEFEND_THE_ATTACK_CONTINENTS } from './map.js';

const MIN_REINFORCEMENTS = 3;
const TERRITORIES_PER_REINFORCEMENT = 2;

export function getReinforcementCount(territoryCount) {
    return Math.max(MIN_REINFORCEMENTS, Math.floor(territoryCount / TERRITORIES_PER_REINFORCEMENT));
}

export const REINFORCEMENT_SOURCE = Object.freeze({ cardExchange: 'cardExchange', continent: 'continent', territories: 'territories' });

export const CONTINENT_REINFORCEMENTS = Object.freeze({
    africa: 3,
    asia: 7,
    europe: 5,
    'north-america': 5,
    oceania: 2,
    'south-america': 2,
});

export function getReinforcementAllocation(territories, memberId, { includeContinentBonuses = false } = {}) {
    const owned = new Set(territories.filter((territory) => territory.memberId === memberId).map(({ territoryId }) => territoryId));
    const sources = [{ kind: REINFORCEMENT_SOURCE.territories, armies: getReinforcementCount(owned.size) }];

    if (includeContinentBonuses) {
        for (const [continentId, territoryIds] of Object.entries(DEFEND_THE_ATTACK_CONTINENTS)) {
            if (territoryIds.every((territoryId) => owned.has(territoryId))) {
                sources.push({ kind: REINFORCEMENT_SOURCE.continent, continentId, armies: CONTINENT_REINFORCEMENTS[continentId] });
            }
        }
    }

    return { total: sources.reduce((total, { armies }) => total + armies, 0), sources };
}

export function getRemainingReinforcements(allocation, additions) {
    const [base, ...bonuses] = allocation.sources;
    const exchange = bonuses.find(({ kind }) => kind === REINFORCEMENT_SOURCE.cardExchange);
    const continentBonuses = bonuses.filter(({ kind }) => kind === REINFORCEMENT_SOURCE.continent);
    const remainingBonuses = continentBonuses.map((bonus) => {
        const placed = DEFEND_THE_ATTACK_CONTINENTS[bonus.continentId]
            .reduce((sum, territoryId) => sum + (additions.get(territoryId) ?? 0), 0);

        return { ...bonus, armies: Math.max(0, bonus.armies - placed) };
    });
    const placedTotal = [...additions.values()].reduce((sum, armies) => sum + armies, 0);
    const total = allocation.total - placedTotal;
    const reserved = remainingBonuses.reduce((sum, { armies }) => sum + armies, 0);
    const unrestricted = total - reserved;
    const remainingExchange = Math.min(exchange?.armies ?? 0, Math.max(0, unrestricted));
    const remainingBase = { ...base, armies: unrestricted - remainingExchange };
    const sources = [remainingBase];

    if (exchange) sources.push({ ...exchange, armies: remainingExchange });

    return { total, sources: [...sources, ...remainingBonuses] };
}
