import {
    type BoardTerritory,
    DEFEND_THE_ATTACK_CONTINENTS,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    type DefendTheAttackContinentId,
    type DefendTheAttackPlayer,
    type DefendTheAttackTerritoryId,
} from '@ludora/contracts/games/defend-the-attack';
import { HttpException } from '@nestjs/common';
import { expect } from 'vitest';

import type { DefendTheAttackMatchState } from '../../src/games/defend-the-attack/rules/match-state.js';

export const ANA = 'member-ana';
export const BRUNO = 'member-bruno';
export const CARLA = 'member-carla';

export const PLAYERS: DefendTheAttackPlayer[] = [
    { memberId: ANA, name: 'Ana', guestNumber: null, color: 'teal', exchangeCount: 0 },
    { memberId: BRUNO, name: 'Bruno', guestNumber: null, color: 'raspberry', exchangeCount: 0 },
    { memberId: CARLA, name: 'Carla', guestNumber: null, color: 'gold', exchangeCount: 0 },
];

/** Ana holds the Americas and Europe (20 territories), Bruno Africa and Asia (18), and Carla Oceania (4). */
export const DEFAULT_CONTINENT_OWNERS: Record<DefendTheAttackContinentId, string> = {
    'north-america': ANA,
    'south-america': ANA,
    europe: ANA,
    africa: BRUNO,
    asia: BRUNO,
    oceania: CARLA,
};

type TerritoryOverride = Partial<Pick<BoardTerritory, 'memberId' | 'armies'>>;

type BoardOptions = {
    owners?: Partial<Record<DefendTheAttackContinentId, string>>;
    territories?: Partial<Record<DefendTheAttackTerritoryId, TerritoryOverride>>;
};

/** Every territory starts with one army and its continent's owner; overrides then change single territories. */
export function createBoard({ owners = {}, territories = {} }: BoardOptions = {}): BoardTerritory[] {
    const continentOwners = { ...DEFAULT_CONTINENT_OWNERS, ...owners };

    return Object.entries(DEFEND_THE_ATTACK_CONTINENTS).flatMap(([continentId, territoryIds]) =>
        territoryIds.map((territoryId) => ({
            territoryId,
            memberId: continentOwners[continentId as DefendTheAttackContinentId],
            armies: 1,
            ...territories[territoryId],
        })));
}

export function findTerritory(territories: readonly BoardTerritory[], territoryId: DefendTheAttackTerritoryId) {
    const territory = territories.find((entry) => entry.territoryId === territoryId);
    if (!territory) throw new Error(`Missing territory ${territoryId}.`);

    return territory;
}

/** A match in its turns phase: Ana is attacking in round 2 and nobody has cards or missions. */
export function createTurnsState(overrides: Partial<DefendTheAttackMatchState> = {}): DefendTheAttackMatchState {
    return {
        phase: DEFEND_THE_ATTACK_MATCH_PHASE.turns,
        revision: 10,
        players: PLAYERS,
        openingRoll: { round: 1, eligibleMemberIds: [], rolls: [] },
        firstPlayerId: ANA,
        turn: { memberId: ANA, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round: 2, conqueredThisTurn: false },
        reinforcements: null,
        territories: createBoard(),
        lastAttack: null,
        lastExchange: null,
        winner: null,
        cards: { stock: [], hands: {} },
        missions: {},
        ...overrides,
    };
}

/** Checks that a rule rejects the move with the given error code, which the web uses to explain it. */
export function expectMoveRejected(move: () => unknown, errorCode: string) {
    let error: unknown;
    try {
        move();
    } catch (caught) {
        error = caught;
    }

    expect(error).toBeInstanceOf(HttpException);
    expect((error as HttpException).getResponse()).toMatchObject({ errorCode });
}
