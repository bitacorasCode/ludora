import { MIN_TERRITORY_ARMIES } from './combat.js';
import { getTerritoryNeighbors } from './map.js';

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
