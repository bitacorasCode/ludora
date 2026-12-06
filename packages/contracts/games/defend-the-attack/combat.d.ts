import type { DefendTheAttackTerritoryId } from './map.js';

export const DIE_SIDES: 6;
export const MIN_DIE_VALUE: 1;
export const MAX_COMBAT_DICE: 3;
export const INITIAL_TERRITORY_ARMIES: 1;
export const MIN_TERRITORY_ARMIES: 1;
export const MIN_ARMIES_TO_ATTACK: 2;
export const CONQUEST_TRANSFER_ARMIES: 1;

/** A territory on the board with its owner and armies. */
export type BoardTerritory = {
    territoryId: DefendTheAttackTerritoryId;
    memberId: string;
    armies: number;
};

export type TerritoryPair = {
    fromTerritoryId: DefendTheAttackTerritoryId;
    toTerritoryId: DefendTheAttackTerritoryId;
};

export type AttackSelection = TerritoryPair;

export type AttackSide = { memberId: string; dice: number[]; losses: number };

export type AttackResult = AttackSelection & {
    previousTerritories: [BoardTerritory, BoardTerritory];
    attacker: AttackSide;
    defender: AttackSide;
    conquered: boolean;
    revision: number;
};

export function getCombatDiceCounts(attackingArmies: number, defendingArmies: number): { attacker: number; defender: number };
