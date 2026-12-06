// Continent and territory IDs match the corresponding SVG elements.
export const DEFEND_THE_ATTACK_CONTINENTS = Object.freeze({
    'north-america': Object.freeze([
        'alaska', 'california', 'greenland', 'mexico', 'new-york',
        'northwest', 'ottawa', 'quebec', 'vancouver',
    ]),
    'south-america': Object.freeze([
        'argentina', 'brazil-paraguay', 'chile-bolivia', 'peru-colombia-venezuela',
    ]),
    europe: Object.freeze([
        'germany', 'iceland', 'moscow', 'norway',
        'southwestern-europe', 'ukraine', 'united-kingdom',
    ]),
    africa: Object.freeze([
        'algeria-nigeria', 'congo', 'egypt', 'madagascar', 'south-africa', 'sudan',
    ]),
    asia: Object.freeze([
        'aral', 'china', 'chita', 'chukotka', 'dudinka', 'india',
        'japan', 'korea', 'middle-east', 'omsk', 'siberia', 'vietnam',
    ]),
    oceania: Object.freeze([
        'australia', 'new-zealand', 'papua', 'solomon-islands',
    ]),
});

export const DEFEND_THE_ATTACK_TERRITORY_IDS = Object.freeze(Object.values(DEFEND_THE_ATTACK_CONTINENTS).flat());

export const MATCH_MISSION_KIND = Object.freeze({
    continents: 'continents',
    elimination: 'elimination',
    territories: 'territories',
});

export function getActiveMatchMission(mission, memberId, territories) {
    if (mission.kind !== MATCH_MISSION_KIND.elimination) return mission;

    const isOwnColor = mission.targetMemberId === memberId;
    const targetEliminated = territories.length > 0 && territories.every((territory) => territory.memberId !== mission.targetMemberId);
    if (!isOwnColor && !targetEliminated) return mission;

    return {
        kind: MATCH_MISSION_KIND.territories,
        count: mission.fallbackTerritoryCount,
        minimumArmies: INITIAL_TERRITORY_ARMIES,
    };
}

// Each pair represents a bidirectional connection between two territories.
export const DEFEND_THE_ATTACK_LAND_CONNECTIONS = Object.freeze([
    ['alaska', 'northwest'],
    ['alaska', 'vancouver'],
    ['algeria-nigeria', 'congo'],
    ['algeria-nigeria', 'egypt'],
    ['algeria-nigeria', 'sudan'],
    ['aral', 'china'],
    ['aral', 'india'],
    ['aral', 'middle-east'],
    ['aral', 'moscow'],
    ['aral', 'omsk'],
    ['argentina', 'brazil-paraguay'],
    ['argentina', 'chile-bolivia'],
    ['brazil-paraguay', 'chile-bolivia'],
    ['brazil-paraguay', 'peru-colombia-venezuela'],
    ['california', 'mexico'],
    ['california', 'new-york'],
    ['california', 'ottawa'],
    ['california', 'vancouver'],
    ['chile-bolivia', 'peru-colombia-venezuela'],
    ['china', 'chita'],
    ['china', 'chukotka'],
    ['china', 'dudinka'],
    ['china', 'india'],
    ['china', 'korea'],
    ['china', 'omsk'],
    ['china', 'vietnam'],
    ['chita', 'chukotka'],
    ['chita', 'dudinka'],
    ['chita', 'siberia'],
    ['chukotka', 'korea'],
    ['chukotka', 'siberia'],
    ['congo', 'south-africa'],
    ['congo', 'sudan'],
    ['dudinka', 'omsk'],
    ['dudinka', 'siberia'],
    ['egypt', 'middle-east'],
    ['egypt', 'sudan'],
    ['germany', 'moscow'],
    ['germany', 'southwestern-europe'],
    ['germany', 'ukraine'],
    ['india', 'middle-east'],
    ['india', 'vietnam'],
    ['mexico', 'new-york'],
    ['mexico', 'peru-colombia-venezuela'],
    ['middle-east', 'moscow'],
    ['middle-east', 'ukraine'],
    ['moscow', 'norway'],
    ['moscow', 'omsk'],
    ['moscow', 'ukraine'],
    ['new-york', 'ottawa'],
    ['new-york', 'quebec'],
    ['northwest', 'ottawa'],
    ['northwest', 'vancouver'],
    ['ottawa', 'quebec'],
    ['ottawa', 'vancouver'],
    ['south-africa', 'sudan'],
    ['southwestern-europe', 'ukraine'],
].map((connection) => Object.freeze(connection)));

// Keep the SVG endpoint order for route IDs while treating each pair as bidirectional.
export const DEFEND_THE_ATTACK_SEA_CONNECTIONS = Object.freeze([
    ['greenland', 'iceland'],
    ['greenland', 'quebec'],
    ['greenland', 'northwest'],
    ['iceland', 'norway'],
    ['iceland', 'united-kingdom'],
    ['united-kingdom', 'norway'],
    ['united-kingdom', 'germany'],
    ['united-kingdom', 'southwestern-europe'],
    ['southwestern-europe', 'algeria-nigeria'],
    ['southwestern-europe', 'egypt'],
    ['ukraine', 'egypt'],
    ['brazil-paraguay', 'algeria-nigeria'],
    ['japan', 'china'],
    ['korea', 'japan'],
    ['japan', 'chukotka'],
    ['solomon-islands', 'vietnam'],
    ['solomon-islands', 'australia'],
    ['solomon-islands', 'new-zealand'],
    ['papua', 'india'],
    ['new-zealand', 'australia'],
    ['papua', 'australia'],
    ['madagascar', 'sudan'],
    ['madagascar', 'south-africa'],
    ['alaska', 'chukotka'],
    ['chile-bolivia', 'new-zealand'],
].map((connection) => Object.freeze(connection)));
const territoryConnections = [...DEFEND_THE_ATTACK_LAND_CONNECTIONS, ...DEFEND_THE_ATTACK_SEA_CONNECTIONS];

export function getTerritoryNeighbors(territory) {
    const neighbors = new Set();
    if (territory === null) return neighbors;

    for (const [from, to] of territoryConnections) {
        if (from === territory) neighbors.add(to);
        if (to === territory) neighbors.add(from);
    }

    return neighbors;
}

export const DIE_SIDES = 6;
export const MIN_DIE_VALUE = 1;
export const INITIAL_TERRITORY_ARMIES = 1;
export const LARGE_TROOP_VALUE = 5;

export const MAX_COMBAT_DICE = 3;
export const MIN_TERRITORY_ARMIES = 1;
export const MIN_ARMIES_TO_ATTACK = MIN_TERRITORY_ARMIES + 1;
export const CONQUEST_TRANSFER_ARMIES = 1;

export const MATCH_TURN_PHASE = Object.freeze({
    attack: 'attack',
    movement: 'movement',
    reinforcements: 'reinforcements',
});

export const MATCH_COMBAT_ERROR_CODES = Object.freeze({
    attackInvalid: 'MATCH_ATTACK_INVALID',
    attackPhaseRequired: 'MATCH_ATTACK_PHASE_REQUIRED',
    cardExchangeInvalid: 'MATCH_CARD_EXCHANGE_INVALID',
    cardExchangeUsed: 'MATCH_CARD_EXCHANGE_USED',
    movementInvalid: 'MATCH_MOVEMENT_INVALID',
    movementPhaseRequired: 'MATCH_MOVEMENT_PHASE_REQUIRED',
    reinforcementInvalid: 'MATCH_REINFORCEMENT_INVALID',
    reinforcementPhaseRequired: 'MATCH_REINFORCEMENT_PHASE_REQUIRED',
    reinforcementsRequired: 'MATCH_REINFORCEMENTS_REQUIRED',
    stateChanged: 'MATCH_STATE_CHANGED',
    turnRequired: 'MATCH_TURN_REQUIRED',
});

export function getCombatDiceCounts(attackingArmies, defendingArmies) {
    return {
        attacker: Math.min(MAX_COMBAT_DICE, attackingArmies - MIN_TERRITORY_ARMIES),
        defender: Math.min(MAX_COMBAT_DICE, defendingArmies),
    };
}

export function getMovableArmyCount(territory) {
    return Math.max(0, territory.armies - MIN_TERRITORY_ARMIES);
}

export function getArmyMovementRoutes(territories, memberId, originId) {
    const owned = new Set(territories.filter(({ memberId: owner }) => owner === memberId).map(({ territoryId }) => territoryId));
    if (!owned.has(originId)) return new Map();

    const routes = new Map([[originId, [originId]]]);
    const queue = [originId];

    for (let index = 0; index < queue.length; index += 1) {
        const territory = queue[index];
        const route = routes.get(territory);

        for (const neighbor of getTerritoryNeighbors(territory)) {
            if (!owned.has(neighbor) || routes.has(neighbor)) continue;

            routes.set(neighbor, [...route, neighbor]);
            queue.push(neighbor);
        }
    }

    routes.delete(originId);
    return routes;
}

export function applyArmyMoves(territories, memberId, moves) {
    if (!moves.length) return territories;

    const board = new Map(territories.map((territory) => [territory.territoryId, territory]));
    const routesByOrigin = new Map();

    for (const { fromTerritoryId, toTerritoryId, armies } of moves) {
        const origin = board.get(fromTerritoryId);
        const target = board.get(toTerritoryId);
        if (!origin || !target || !Number.isSafeInteger(armies) || armies < 1 || armies > getMovableArmyCount(origin)) {
            return null;
        }

        const routes = routesByOrigin.get(fromTerritoryId) ?? getArmyMovementRoutes(territories, memberId, fromTerritoryId);
        if (!routes.has(toTerritoryId)) return null;

        routesByOrigin.set(fromTerritoryId, routes);
        board.set(fromTerritoryId, { ...origin, armies: origin.armies - armies });
        board.set(toTerritoryId, { ...target, armies: target.armies + armies });
    }

    return [...board.values()];
}

const MIN_REINFORCEMENTS = 3;
const TERRITORIES_PER_REINFORCEMENT = 2;

export function getReinforcementCount(territoryCount) {
    return Math.max(MIN_REINFORCEMENTS, Math.floor(territoryCount / TERRITORIES_PER_REINFORCEMENT));
}

export const REINFORCEMENT_SOURCE = Object.freeze({ cardExchange: 'cardExchange', continent: 'continent', territories: 'territories' });

export const CARD_EXCHANGE_REWARDS = Object.freeze([4, 6, 8, 10, 12, 15, 20]);
export const CARD_EXCHANGE_REWARD_INCREASE = 5;
const CARD_EXCHANGE_TERRITORY_ARMIES = 2;

export function getCardExchangeArmies(completedExchanges) {
    const extraExchanges = completedExchanges - CARD_EXCHANGE_REWARDS.length + 1;
    return CARD_EXCHANGE_REWARDS[completedExchanges] ?? CARD_EXCHANGE_REWARDS.at(-1) + extraExchanges * CARD_EXCHANGE_REWARD_INCREASE;
}

export function getCardExchangeTerritoryBonuses(cards, territories, memberId) {
    return territories.filter((territory) => territory.memberId === memberId && cards.includes(territory.territoryId))
        .map(({ territoryId }) => ({ territoryId, armies: CARD_EXCHANGE_TERRITORY_ARMIES }));
}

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

export const MATCH_PLAYER_COLORS = Object.freeze({
    teal: '#0f5961',
    raspberry: '#b53662',
    gold: '#eebc35',
    violet: '#753ea4',
    green: '#319546',
    blue: '#61a7f4',
});

/** Move paths under the game's match route, `rooms/:roomId/match/territorial-conquest`. */
export const DEFEND_THE_ATTACK_MOVE_PATH = Object.freeze({
    chooseColor: 'color',
    rollOpeningDie: 'roll',
    placeReinforcements: 'placement',
    exchangeCards: 'cards/exchange',
    attack: 'attack',
    endTurn: 'turn/end',
    startArmyMovement: 'turn/movement',
});
