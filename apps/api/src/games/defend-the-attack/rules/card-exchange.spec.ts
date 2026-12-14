import {
    DEFEND_THE_ATTACK_ERROR_CODES,
    DEFEND_THE_ATTACK_MATCH_PHASE,
    DEFEND_THE_ATTACK_TURN_STEP,
    getReinforcementAllocation,
    REINFORCEMENT_SOURCE,
    type TerritoryDeckCardId,
} from '@ludora/contracts/games/defend-the-attack';

import {
    ANA,
    createBoard,
    createTurnsState,
    expectMoveRejected,
    findTerritory,
    PLAYERS,
} from '../../../../test/fixtures/defend-the-attack.js';
import { exchangeCards } from './card-exchange.js';
import type { DefendTheAttackMatchState } from './match-state.js';

// Alaska, Argentina, and China share the circle; Ana owns the first two.
const CIRCLE_SET: TerritoryDeckCardId[] = ['alaska', 'argentina', 'china'];
const territories = createBoard();

function createExchangeState(hand: TerritoryDeckCardId[], overrides: Partial<DefendTheAttackMatchState> = {}) {
    return createTurnsState({
        turn: { memberId: ANA, step: DEFEND_THE_ATTACK_TURN_STEP.reinforcements, round: 2, conqueredThisTurn: false },
        reinforcements: getReinforcementAllocation(territories, ANA, { includeContinentBonuses: true }),
        cards: { stock: ['wild-2'], hands: { [ANA]: hand } },
        ...overrides,
    });
}

function withExchangeCount(exchangeCount: number) {
    return PLAYERS.map((player) => player.memberId === ANA ? { ...player, exchangeCount } : player);
}

describe('exchangeCards', () => {
    it('adds the exchange armies to the reinforcements and two armies to each owned exchanged territory', () => {
        const state = createExchangeState([...CIRCLE_SET, 'egypt']);
        const match = exchangeCards(state, ANA, 10, CIRCLE_SET);

        expect(match.reinforcements?.total).toBe(state.reinforcements!.total + 4);
        expect(match.reinforcements?.sources.slice(0, 2)).toEqual([
            state.reinforcements!.sources[0],
            { kind: REINFORCEMENT_SOURCE.cardExchange, armies: 4 },
        ]);
        expect(findTerritory(match.territories, 'alaska').armies).toBe(3);
        expect(findTerritory(match.territories, 'argentina').armies).toBe(3);
        expect(findTerritory(match.territories, 'china').armies).toBe(1);
        expect(match.lastExchange).toEqual({
            memberId: ANA,
            revision: 11,
            territoryBonuses: [{ territoryId: 'alaska', armies: 2 }, { territoryId: 'argentina', armies: 2 }],
        });
        expect(match.players[0].exchangeCount).toBe(1);
    });

    it('returns the exchanged cards to the bottom of the stock', () => {
        const match = exchangeCards(createExchangeState([...CIRCLE_SET, 'egypt']), ANA, 10, CIRCLE_SET);

        expect(match.cards).toEqual({ stock: [...CIRCLE_SET, 'wild-2'], hands: { [ANA]: ['egypt'] } });
    });

    it.each([
        ['three different symbols', ['alaska', 'california', 'aral']],
        ['a wildcard', ['wild-1', 'alaska', 'california']],
    ] as const)('accepts a set with %s', (_case, cards) => {
        expect(() => exchangeCards(createExchangeState([...cards]), ANA, 10, cards)).not.toThrow();
    });

    it.each([
        [0, 4],
        [6, 20],
        [7, 25],
        [8, 30],
    ])('grants more armies with each completed exchange (%i before → %i armies)', (exchangeCount, armies) => {
        const state = createExchangeState(CIRCLE_SET, { players: withExchangeCount(exchangeCount) });

        expect(exchangeCards(state, ANA, 10, CIRCLE_SET).reinforcements?.total).toBe(state.reinforcements!.total + armies);
    });

    it.each([
        ['a set with two matching symbols and one different', ['alaska', 'argentina', 'california'], ['alaska', 'argentina', 'california']],
        ['cards outside the hand', ['alaska', 'argentina'], CIRCLE_SET],
        ['fewer than three cards', CIRCLE_SET, ['alaska', 'argentina']],
    ] as const)('rejects %s', (_case, hand, cards) => {
        expectMoveRejected(() => exchangeCards(createExchangeState([...hand]), ANA, 10, cards), DEFEND_THE_ATTACK_ERROR_CODES.cardExchangeInvalid);
    });

    it('allows a single exchange per turn', () => {
        const exchanged = exchangeCards(createExchangeState([...CIRCLE_SET, 'california', 'aral', 'wild-1']), ANA, 10, CIRCLE_SET);

        expectMoveRejected(() => exchangeCards(exchanged, ANA, 11, ['california', 'aral', 'wild-1']), DEFEND_THE_ATTACK_ERROR_CODES.cardExchangeUsed);
    });

    it('only exchanges during turn reinforcements', () => {
        const initialPlacement = createExchangeState(CIRCLE_SET, { phase: DEFEND_THE_ATTACK_MATCH_PHASE.initialPlacement });
        const attacking = createExchangeState(CIRCLE_SET, { turn: createTurnsState().turn });

        expectMoveRejected(() => exchangeCards(initialPlacement, ANA, 10, CIRCLE_SET), DEFEND_THE_ATTACK_ERROR_CODES.reinforcementStepRequired);
        expectMoveRejected(() => exchangeCards(attacking, ANA, 10, CIRCLE_SET), DEFEND_THE_ATTACK_ERROR_CODES.reinforcementStepRequired);
    });
});
