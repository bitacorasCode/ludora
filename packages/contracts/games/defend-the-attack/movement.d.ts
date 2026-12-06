import type { BoardTerritory, TerritoryPair } from './combat.js';
import type { DefendTheAttackTerritoryId } from './map.js';

export type ArmyMove = TerritoryPair & { armies: number };

export function getMovableArmyCount(territory: BoardTerritory): number;
export function getArmyMovementRoutes(
    territories: readonly BoardTerritory[], memberId: string, originId: DefendTheAttackTerritoryId,
): Map<DefendTheAttackTerritoryId, readonly DefendTheAttackTerritoryId[]>;
export function applyArmyMoves(territories: BoardTerritory[], memberId: string, moves: readonly ArmyMove[]): BoardTerritory[] | null;
