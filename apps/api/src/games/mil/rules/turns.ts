import {
    MIL_DRAW_SOURCE,
    MIL_ERROR_CODES,
    MIL_TURN_STEP,
    type MilDrawSource,
    type MilTurnStep,
} from '@ludora/contracts/games/mil';
import { BadRequestException, ConflictException } from '@nestjs/common';

import { getNextSeat, type MilMatchState } from './mil-state.js';

function requireTurnStep(state: MilMatchState, memberId: string, expectedRevision: number, step: MilTurnStep) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the table and try again.', {
            errorCode: MIL_ERROR_CODES.stateChanged,
        });
    }
    if (state.turn?.memberId !== memberId) {
        throw new ConflictException('It is not your turn.', { errorCode: MIL_ERROR_CODES.turnRequired });
    }
    if (state.turn.step !== step) {
        throw step === MIL_TURN_STEP.draw
            ? new ConflictException('Discard a card to finish your turn.', { errorCode: MIL_ERROR_CODES.discardRequired })
            : new ConflictException('Draw before you discard.', { errorCode: MIL_ERROR_CODES.drawRequired });
    }
}

/** Takes the top card of the stock, or every card in the discard pile. */
export function drawCards(
    state: MilMatchState, memberId: string, expectedRevision: number, source: MilDrawSource,
): MilMatchState {
    requireTurnStep(state, memberId, expectedRevision, MIL_TURN_STEP.draw);

    const { stock, discardPile } = state;
    const fromStock = source === MIL_DRAW_SOURCE.stock;

    if (fromStock && !stock.length) {
        throw new ConflictException('The stock is empty.', { errorCode: MIL_ERROR_CODES.stockEmpty });
    }
    if (!fromStock && !discardPile.length) {
        throw new ConflictException('The discard pile is empty.', { errorCode: MIL_ERROR_CODES.discardPileEmpty });
    }

    const drawn = fromStock ? stock.slice(0, 1) : discardPile;

    return {
        ...state,
        revision: state.revision + 1,
        stock: fromStock ? stock.slice(1) : stock,
        discardPile: fromStock ? discardPile : [],
        hands: { ...state.hands, [memberId]: [...state.hands[memberId], ...drawn] },
        turn: { memberId, step: MIL_TURN_STEP.discard },
        lastDraw: { memberId, source, cardCount: drawn.length, cardIds: drawn.map(({ id }) => id) },
    };
}

/** Places any card from the hand on the discard pile and passes the turn to the next seat. */
export function discardCard(
    state: MilMatchState, memberId: string, expectedRevision: number, cardId: string,
): MilMatchState {
    requireTurnStep(state, memberId, expectedRevision, MIL_TURN_STEP.discard);

    const hand = state.hands[memberId];
    const card = hand.find(({ id }) => id === cardId);

    if (!card) {
        throw new BadRequestException('Choose a card from your hand.', { errorCode: MIL_ERROR_CODES.cardNotInHand });
    }

    return {
        ...state,
        revision: state.revision + 1,
        discardPile: [...state.discardPile, card],
        hands: { ...state.hands, [memberId]: hand.filter(({ id }) => id !== cardId) },
        turn: { memberId: getNextSeat(state.players, memberId).memberId, step: MIL_TURN_STEP.draw },
    };
}
