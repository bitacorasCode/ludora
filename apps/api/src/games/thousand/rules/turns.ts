import {
    THOUSAND_DRAW_SOURCE,
    THOUSAND_ERROR_CODES,
    THOUSAND_TURN_STEP,
    type ThousandDrawSource,
} from '@ludora/contracts/games/thousand';
import { ConflictException } from '@nestjs/common';

import { getNextSeat, type ThousandMatchState } from './thousand-state.js';
import { finishIfHandEmpty, requireTurnStep, takeFromHand } from './turn-guards.js';

/** Starts the turn by taking the top card of the stock, or every card in the discard pile. */
export function drawCards(
    state: ThousandMatchState, memberId: string, expectedRevision: number, source: ThousandDrawSource,
): ThousandMatchState {
    requireTurnStep(state, memberId, expectedRevision, THOUSAND_TURN_STEP.draw);

    const { stock, discardPile } = state;
    const fromStock = source === THOUSAND_DRAW_SOURCE.stock;

    if (fromStock && !stock.length) {
        throw new ConflictException('The stock is empty.', { errorCode: THOUSAND_ERROR_CODES.stockEmpty });
    }
    if (!fromStock && !discardPile.length) {
        throw new ConflictException('The discard pile is empty.', { errorCode: THOUSAND_ERROR_CODES.discardPileEmpty });
    }

    const drawn = fromStock ? stock.slice(0, 1) : discardPile;

    return {
        ...state,
        revision: state.revision + 1,
        stock: fromStock ? stock.slice(1) : stock,
        discardPile: fromStock ? discardPile : [],
        hands: { ...state.hands, [memberId]: [...state.hands[memberId], ...drawn] },
        turn: { memberId, step: THOUSAND_TURN_STEP.play },
        lastDraw: { memberId, source, cardCount: drawn.length, cardIds: drawn.map(({ id }) => id) },
    };
}

/**
 * Ends the turn by placing any card from the hand on the discard pile. Discarding
 * the last card wins the match; otherwise the next seat plays.
 */
export function discardCard(
    state: ThousandMatchState, memberId: string, expectedRevision: number, cardId: string,
): ThousandMatchState {
    requireTurnStep(state, memberId, expectedRevision, THOUSAND_TURN_STEP.play);

    const { cards: [card], rest } = takeFromHand(state, memberId, [cardId]);
    const next = {
        ...state,
        revision: state.revision + 1,
        discardPile: [...state.discardPile, card],
        hands: { ...state.hands, [memberId]: rest },
        turn: { memberId: getNextSeat(state.players, memberId).memberId, step: THOUSAND_TURN_STEP.draw },
        turnNumber: state.turnNumber + 1,
    };

    return finishIfHandEmpty(next, memberId);
}
