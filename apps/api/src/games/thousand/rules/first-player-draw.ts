import {
    getFirstPlayerDrawValue,
    THOUSAND_HAND_SIZE,
    THOUSAND_MATCH_PHASE,
    THOUSAND_TURN_STEP,
    type ThousandCard,
    type ThousandPlayer,
} from '@ludora/contracts/games/thousand';

import { createShuffledThousandDeck } from './deck.js';
import { getNextSeat, type ThousandMatchState } from './thousand-state.js';

const FIRST_ROUND = 1;
const INITIAL_REVISION = 0;
const FIRST_TURN_NUMBER = 1;

export function createThousandMatch(players: ThousandPlayer[]): ThousandMatchState {
    return {
        players,
        revision: INITIAL_REVISION,
        phase: THOUSAND_MATCH_PHASE.firstPlayerDraw,
        firstPlayerDraw: {
            round: FIRST_ROUND,
            eligibleMemberIds: players.map(({ memberId }) => memberId),
            draws: [],
            deck: createShuffledThousandDeck(),
        },
        firstPlayerId: null,
        dealerId: null,
        stock: [],
        discardPile: [],
        hands: {},
        turn: null,
        lastDraw: null,
        turnNumber: 0,
        melds: [],
        laidDownTurns: {},
        winnerId: null,
    };
}

/**
 * Each eligible player draws one card. The highest card plays first; tied players
 * draw again until one of them wins. Repeated requests leave the state unchanged.
 */
export function recordFirstPlayerDraw(state: ThousandMatchState, memberId: string, round: number): ThousandMatchState {
    const { firstPlayerDraw } = state;

    if (
        state.phase !== THOUSAND_MATCH_PHASE.firstPlayerDraw
        || round !== firstPlayerDraw.round
        || !firstPlayerDraw.eligibleMemberIds.includes(memberId)
        || firstPlayerDraw.draws.some((draw) => draw.memberId === memberId && draw.round === round)
    ) return state;

    const [card, ...deck] = firstPlayerDraw.deck.length ? firstPlayerDraw.deck : createShuffledThousandDeck();
    const draws = [
        ...firstPlayerDraw.draws.filter((draw) => draw.memberId !== memberId),
        { memberId, round, card },
    ];
    const next = {
        ...state,
        revision: state.revision + 1,
        firstPlayerDraw: { ...firstPlayerDraw, draws, deck },
    };
    const roundDraws = draws.filter((draw) => draw.round === round);

    if (roundDraws.length < firstPlayerDraw.eligibleMemberIds.length) return next;

    const highest = Math.max(...roundDraws.map((draw) => getFirstPlayerDrawValue(draw.card)));
    const leaders = roundDraws.filter((draw) => getFirstPlayerDrawValue(draw.card) === highest);

    if (leaders.length > 1) {
        return {
            ...next,
            firstPlayerDraw: {
                ...next.firstPlayerDraw,
                round: round + 1,
                eligibleMemberIds: leaders.map((draw) => draw.memberId),
            },
        };
    }

    return dealFirstRound(next, leaders[0].memberId);
}

/** The player before the first player deals 12 cards to everyone and turns up the first discard. */
function dealFirstRound(state: ThousandMatchState, firstPlayerId: string): ThousandMatchState {
    const { players } = state;
    const deck = createShuffledThousandDeck();
    const firstSeat = players.findIndex((player) => player.memberId === firstPlayerId);
    const dealingOrder = [...players.slice(firstSeat), ...players.slice(0, firstSeat)];
    const hands: Record<string, ThousandCard[]> = Object.fromEntries(players.map(({ memberId }) => [memberId, []]));
    const dealtCount = THOUSAND_HAND_SIZE * players.length;

    deck.slice(0, dealtCount).forEach((card, index) => {
        hands[dealingOrder[index % dealingOrder.length].memberId].push(card);
    });

    const [firstDiscard, ...stock] = deck.slice(dealtCount);

    return {
        ...state,
        phase: THOUSAND_MATCH_PHASE.playing,
        firstPlayerDraw: { ...state.firstPlayerDraw, eligibleMemberIds: [], deck: [] },
        firstPlayerId,
        dealerId: getNextSeat(players, firstPlayerId, -1).memberId,
        stock,
        discardPile: [firstDiscard],
        hands,
        turn: { memberId: firstPlayerId, step: THOUSAND_TURN_STEP.draw },
        turnNumber: FIRST_TURN_NUMBER,
    };
}
