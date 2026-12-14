import { DEFEND_THE_ATTACK_ERROR_CODES, DEFEND_THE_ATTACK_TURN_STEP } from '@ludora/contracts/games/defend-the-attack';
import { vi } from 'vitest';

import {
    ANA,
    BRUNO,
    CARLA,
    createBoard,
    createTurnsState,
    expectMoveRejected,
    findTerritory,
} from '../../../../test/fixtures/defend-the-attack.js';
import { resolveAttack } from './combat.js';
import { rollDie } from './dice.js';
import type { DefendTheAttackMatchState } from './match-state.js';

vi.mock('./dice.js', () => ({ rollDie: vi.fn() }));

const ALASKA_TO_NORTHWEST = { fromTerritoryId: 'alaska', toTerritoryId: 'northwest' } as const;

/** Bruno holds Northwest, next to Ana's Alaska. */
function createAttackState(alaskaArmies: number, northwestArmies: number, overrides: Partial<DefendTheAttackMatchState> = {}) {
    return createTurnsState({
        territories: createBoard({
            territories: { alaska: { armies: alaskaArmies }, northwest: { memberId: BRUNO, armies: northwestArmies } },
        }),
        ...overrides,
    });
}

/** Dice are rolled attacker first, then defender. */
function mockDice(...values: number[]) {
    for (const value of values) vi.mocked(rollDie).mockReturnValueOnce(value);
}

describe('resolveAttack', () => {
    beforeEach(() => {
        vi.mocked(rollDie).mockReset();
    });

    it('compares the highest dice in pairs and moves one army into a conquered territory', () => {
        // Four armies attack with three dice; two armies defend with two.
        mockDice(1, 6, 5, 4, 5);
        const match = resolveAttack(createAttackState(4, 2), ANA, 10, ALASKA_TO_NORTHWEST);

        expect(match.lastAttack).toMatchObject({
            attacker: { memberId: ANA, dice: [6, 5, 1], losses: 0 },
            defender: { memberId: BRUNO, dice: [5, 4], losses: 2 },
            conquered: true,
            revision: 11,
        });
        expect(findTerritory(match.territories, 'alaska').armies).toBe(3);
        expect(findTerritory(match.territories, 'northwest')).toEqual({ territoryId: 'northwest', memberId: ANA, armies: 1 });
        expect(match.turn?.conqueredThisTurn).toBe(true);
        expect(match.revision).toBe(11);
    });

    it('gives ties to the defender', () => {
        mockDice(3, 3, 3, 1, 1);
        const match = resolveAttack(createAttackState(3, 3), ANA, 10, ALASKA_TO_NORTHWEST);

        expect(match.lastAttack).toMatchObject({ attacker: { losses: 1 }, defender: { losses: 1 }, conquered: false });
        expect(findTerritory(match.territories, 'alaska').armies).toBe(2);
        expect(findTerritory(match.territories, 'northwest')).toMatchObject({ memberId: BRUNO, armies: 2 });
        expect(match.turn?.conqueredThisTurn).toBe(false);
    });

    it('keeps the turn marked as conquering after a later failed attack', () => {
        mockDice(1, 6);
        const state = createAttackState(2, 1, { turn: { ...createTurnsState().turn!, conqueredThisTurn: true } });

        expect(resolveAttack(state, ANA, 10, ALASKA_TO_NORTHWEST).turn?.conqueredThisTurn).toBe(true);
    });

    it('gives the eliminator every card of the eliminated player', () => {
        mockDice(5, 2, 4);
        const state = createTurnsState({
            territories: createBoard({
                owners: { africa: CARLA, asia: CARLA },
                territories: { alaska: { armies: 3 }, northwest: { memberId: BRUNO } },
            }),
            cards: { stock: [], hands: { [ANA]: ['china'], [BRUNO]: ['wild-1', 'egypt'] } },
        });
        const match = resolveAttack(state, ANA, 10, ALASKA_TO_NORTHWEST);

        expect(match.cards.hands).toEqual({ [ANA]: ['china', 'wild-1', 'egypt'], [BRUNO]: [] });
    });

    it('keeps the cards when the defender still owns territories', () => {
        mockDice(5, 2, 4);
        const state = createAttackState(3, 1, { cards: { stock: [], hands: { [BRUNO]: ['wild-1'] } } });

        expect(resolveAttack(state, ANA, 10, ALASKA_TO_NORTHWEST).cards).toBe(state.cards);
    });

    it.each([
        ['an origin with a single army', createAttackState(1, 1), ALASKA_TO_NORTHWEST],
        ['an origin the attacker does not own', createAttackState(3, 3), { fromTerritoryId: 'northwest', toTerritoryId: 'alaska' }],
        ['a target the attacker owns', createAttackState(3, 1), { fromTerritoryId: 'alaska', toTerritoryId: 'vancouver' }],
        ['a target that is not a neighbor', createTurnsState({
            territories: createBoard({ territories: { alaska: { armies: 3 }, argentina: { memberId: BRUNO } } }),
        }), { fromTerritoryId: 'alaska', toTerritoryId: 'argentina' }],
    ] as const)('rejects an attack from %s', (_case, state, selection) => {
        expectMoveRejected(() => resolveAttack(state, ANA, 10, selection), DEFEND_THE_ATTACK_ERROR_CODES.attackInvalid);
    });

    it('rejects attacks before reinforcements are placed and after the attack step', () => {
        const turn = createTurnsState().turn!;
        const placing = createAttackState(3, 1, { turn: { ...turn, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements } });
        const moving = createAttackState(3, 1, { turn: { ...turn, step: DEFEND_THE_ATTACK_TURN_STEP.movement } });

        expectMoveRejected(() => resolveAttack(placing, ANA, 10, ALASKA_TO_NORTHWEST), DEFEND_THE_ATTACK_ERROR_CODES.reinforcementsRequired);
        expectMoveRejected(() => resolveAttack(moving, ANA, 10, ALASKA_TO_NORTHWEST), DEFEND_THE_ATTACK_ERROR_CODES.attackStepRequired);
    });
});
