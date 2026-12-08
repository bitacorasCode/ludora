import type { BoardTerritory } from './combat.js';
import type { DefendTheAttackContinentId } from './map.js';
import type { DefendTheAttackColor } from './match.js';

export const DEFEND_THE_ATTACK_MISSION_KIND: Readonly<{
    continents: 'continents';
    elimination: 'elimination';
    territories: 'territories';
}>;

export type DefendTheAttackMission =
    | {
        kind: typeof DEFEND_THE_ATTACK_MISSION_KIND.continents;
        continents: [DefendTheAttackContinentId, DefendTheAttackContinentId];
        needsThirdContinent: boolean;
    }
    | {
        kind: typeof DEFEND_THE_ATTACK_MISSION_KIND.elimination;
        targetMemberId: string;
        targetColor: DefendTheAttackColor;
        fallbackTerritoryCount: number;
    }
    | {
        kind: typeof DEFEND_THE_ATTACK_MISSION_KIND.territories;
        count: number;
        minimumArmies: number;
    };

export const DEFEND_THE_ATTACK_VICTORY_KIND: Readonly<{ mission: 'mission'; worldDomination: 'world-domination' }>;

export type DefendTheAttackVictory = {
    memberId: string;
    /** The attack that decided the match, or null when the mission was completed another way. */
    attackRevision: number | null;
} & (
    | { kind: typeof DEFEND_THE_ATTACK_VICTORY_KIND.mission; mission: DefendTheAttackMission }
    | { kind: typeof DEFEND_THE_ATTACK_VICTORY_KIND.worldDomination }
);

export function getActiveMission(
    mission: DefendTheAttackMission, memberId: string, territories: readonly BoardTerritory[],
): DefendTheAttackMission;
