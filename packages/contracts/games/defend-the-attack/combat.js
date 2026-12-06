export const DIE_SIDES = 6;
export const MIN_DIE_VALUE = 1;
export const MAX_COMBAT_DICE = 3;

export const INITIAL_TERRITORY_ARMIES = 1;
export const MIN_TERRITORY_ARMIES = 1;
export const MIN_ARMIES_TO_ATTACK = MIN_TERRITORY_ARMIES + 1;
export const CONQUEST_TRANSFER_ARMIES = 1;

export function getCombatDiceCounts(attackingArmies, defendingArmies) {
    return {
        attacker: Math.min(MAX_COMBAT_DICE, attackingArmies - MIN_TERRITORY_ARMIES),
        defender: Math.min(MAX_COMBAT_DICE, defendingArmies),
    };
}
