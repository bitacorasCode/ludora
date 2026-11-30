import {
    THOUSAND_ERROR_CODES,
    THOUSAND_MATCH_PHASE,
    THOUSAND_TURN_STEP,
    type ThousandTurnStep,
} from '@ludora/contracts/games/thousand';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { ThousandMatchState } from './thousand-state.js';

/** Rejects moves made on an outdated table, out of turn, or at the wrong step. */
export function requireTurnStep(
    state: ThousandMatchState, memberId: string, expectedRevision: number, step: ThousandTurnStep,
) {
    if (expectedRevision !== state.revision) {
        throw new ConflictException('The match changed. Review the table and try again.', {
            errorCode: THOUSAND_ERROR_CODES.stateChanged,
        });
    }
    if (state.turn?.memberId !== memberId) {
        throw new ConflictException('It is not your turn.', { errorCode: THOUSAND_ERROR_CODES.turnRequired });
    }
    if (state.turn.step !== step) {
        throw step === THOUSAND_TURN_STEP.draw
            ? new ConflictException('Discard a card to finish your turn.', { errorCode: THOUSAND_ERROR_CODES.discardRequired })
            : new ConflictException('Draw before you play.', { errorCode: THOUSAND_ERROR_CODES.drawRequired });
    }
}

/** Splits the requested cards from the rest of the hand. Every ID must be distinct and held. */
export function takeFromHand(state: ThousandMatchState, memberId: string, cardIds: readonly string[]) {
    const hand = state.hands[memberId];
    const requested = new Set(cardIds);
    const cards = cardIds.map((id) => hand.find((card) => card.id === id));

    if (requested.size !== cardIds.length || cards.some((card) => card === undefined)) {
        throw new BadRequestException('Choose cards from your hand.', { errorCode: THOUSAND_ERROR_CODES.cardNotInHand });
    }

    return {
        cards: cards.filter((card) => card !== undefined),
        rest: hand.filter((card) => !requested.has(card.id)),
    };
}

/** A player who runs out of cards wins and the match ends. */
export function finishIfHandEmpty(state: ThousandMatchState, memberId: string): ThousandMatchState {
    if (state.hands[memberId].length > 0) return state;

    return { ...state, phase: THOUSAND_MATCH_PHASE.finished, turn: null, winnerId: memberId };
}
