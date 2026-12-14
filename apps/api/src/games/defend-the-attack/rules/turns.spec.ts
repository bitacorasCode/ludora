import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
} from '@ludora/contracts/games/defend-the-attack';

import {
    ANA,
    BRUNO,
    CARLA,
    createBoard,
    createTurnsState,
    expectMoveRejected,
    findTerritory,
} from '../../../../test/fixtures/defend-the-attack.js';
import type { DefendTheAttackMatchState } from './match-state.js';
import { advanceTurn, startArmyMovement } from './turns.js';

function createTurn(memberId: string, overrides: Partial<NonNullable<DefendTheAttackMatchState['turn']>> = {}) {
    return { memberId, step: DEFEND_THE_ATTACK_TURN_STEP.attack, round: 2, conqueredThisTurn: false, ...overrides };
}

describe('turn checks', () => {
    it('rejects moves sent against an older revision', () => {
        expectMoveRejected(() => startArmyMovement(createTurnsState(), ANA, 9), DEFEND_THE_ATTACK_ERROR_CODES.stateChanged);
    });

    it('rejects moves from a player whose turn it is not', () => {
        expectMoveRejected(() => startArmyMovement(createTurnsState(), BRUNO, 10), DEFEND_THE_ATTACK_ERROR_CODES.turnRequired);
    });
});

describe('startArmyMovement', () => {
    it('ends the attack step', () => {
        const match = startArmyMovement(createTurnsState(), ANA, 10);

        expect(match.turn?.step).toBe(DEFEND_THE_ATTACK_TURN_STEP.movement);
        expect(match.revision).toBe(11);
    });

    it('ignores a repeated request', () => {
        const state = createTurnsState({ turn: createTurn(ANA, { step: DEFEND_THE_ATTACK_TURN_STEP.movement }) });

        expect(startArmyMovement(state, ANA, 10)).toBe(state);
    });

    it('requires the reinforcements to be placed first', () => {
        const state = createTurnsState({ turn: createTurn(ANA, { step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements }) });

        expectMoveRejected(() => startArmyMovement(state, ANA, 10), DEFEND_THE_ATTACK_ERROR_CODES.reinforcementsRequired);
    });
});

describe('advanceTurn', () => {
    it('hands the turn to the next seat with reinforcements that include continent bonuses', () => {
        const match = advanceTurn(createTurnsState(), ANA, 10, []);

        expect(match.turn).toEqual(createTurn(BRUNO, { step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements }));
        // Eighteen territories earn nine armies, plus three for Africa and seven for Asia.
        expect(match.reinforcements).toEqual({
            total: 19,
            sources: [
                { kind: 'territories', armies: 9 },
                { kind: 'continent', continentId: 'africa', armies: 3 },
                { kind: 'continent', continentId: 'asia', armies: 7 },
            ],
        });
        expect(match.revision).toBe(11);
    });

    it('starts a new round after the last seat', () => {
        const match = advanceTurn(createTurnsState({ turn: createTurn(CARLA) }), CARLA, 10, []);

        expect(match.turn).toMatchObject({ memberId: ANA, round: 3 });
    });

    it('starts each first-round turn in the attack step without reinforcements', () => {
        const match = advanceTurn(createTurnsState({ turn: createTurn(ANA, { round: 1 }) }), ANA, 10, []);

        expect(match.turn).toEqual(createTurn(BRUNO, { round: 1 }));
        expect(match.reinforcements).toBeNull();
    });

    it('skips players without territories', () => {
        const state = createTurnsState({ territories: createBoard({ owners: { africa: CARLA, asia: CARLA } }) });

        expect(advanceTurn(state, ANA, 10, []).turn?.memberId).toBe(CARLA);
    });

    it('draws the top card after a turn with a conquest', () => {
        const state = createTurnsState({
            turn: createTurn(ANA, { conqueredThisTurn: true }),
            cards: { stock: ['alaska', 'wild-1'], hands: {} },
        });

        expect(advanceTurn(state, ANA, 10, []).cards).toEqual({ stock: ['alaska'], hands: { [ANA]: ['wild-1'] } });
    });

    it('draws no card without a conquest or once the stock is empty', () => {
        const withoutConquest = createTurnsState({ cards: { stock: ['alaska'], hands: {} } });
        const emptyStock = createTurnsState({ turn: createTurn(ANA, { conqueredThisTurn: true }) });

        expect(advanceTurn(withoutConquest, ANA, 10, []).cards).toBe(withoutConquest.cards);
        expect(advanceTurn(emptyStock, ANA, 10, []).cards).toBe(emptyStock.cards);
    });

    it('applies the army moves of the movement step along owned routes', () => {
        const state = createTurnsState({
            turn: createTurn(ANA, { step: DEFEND_THE_ATTACK_TURN_STEP.movement }),
            territories: createBoard({ territories: { alaska: { armies: 4 } } }),
        });
        const match = advanceTurn(state, ANA, 10, [{ fromTerritoryId: 'alaska', toTerritoryId: 'mexico', armies: 3 }]);

        expect(findTerritory(match.territories, 'alaska').armies).toBe(1);
        expect(findTerritory(match.territories, 'mexico').armies).toBe(4);
    });

    it('rejects army moves outside the movement step', () => {
        const state = createTurnsState({ territories: createBoard({ territories: { alaska: { armies: 4 } } }) });

        expectMoveRejected(
            () => advanceTurn(state, ANA, 10, [{ fromTerritoryId: 'alaska', toTerritoryId: 'northwest', armies: 1 }]),
            DEFEND_THE_ATTACK_ERROR_CODES.movementStepRequired,
        );
    });

    it.each([
        ['leaves no army at the origin', { alaska: { armies: 3 } }, { fromTerritoryId: 'alaska', toTerritoryId: 'northwest', armies: 3 }],
        ['crosses enemy territory', {
            alaska: { armies: 3 },
            northwest: { memberId: BRUNO },
            vancouver: { memberId: BRUNO },
        }, { fromTerritoryId: 'alaska', toTerritoryId: 'california', armies: 1 }],
    ] as const)('rejects a move that %s', (_case, territories, move) => {
        const state = createTurnsState({
            turn: createTurn(ANA, { step: DEFEND_THE_ATTACK_TURN_STEP.movement }),
            territories: createBoard({ territories }),
        });

        expectMoveRejected(() => advanceTurn(state, ANA, 10, [move]), DEFEND_THE_ATTACK_ERROR_CODES.movementInvalid);
    });

    it('finishes an inconsistent match where nobody else owns territory', () => {
        const state = createTurnsState({ territories: createBoard({ owners: { africa: ANA, asia: ANA, oceania: ANA } }) });

        expect(advanceTurn(state, ANA, 10, [])).toMatchObject({ phase: DEFEND_THE_ATTACK_MATCH_PHASE.finished, turn: null });
    });
});
