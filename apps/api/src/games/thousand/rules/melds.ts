import {
    getThousandGroupProblem,
    isThousandFirstLap,
    THOUSAND_ERROR_CODES,
    THOUSAND_INITIAL_MELD_GROUP_COUNT,
    THOUSAND_MIN_GROUP_SIZE,
    THOUSAND_TURN_STEP,
    type ThousandCard,
    type ThousandMeld,
} from '@ludora/contracts/games/thousand';
import { BadRequestException, ConflictException } from '@nestjs/common';

import type { ThousandMatchState } from './thousand-state.js';
import { finishIfHandEmpty, requireTurnStep, takeFromHand } from './turn-guards.js';

/** Appends groups to the table. Melds are never removed, so their position makes a stable ID. */
function appendMelds(state: ThousandMatchState, memberId: string, groups: ThousandCard[][]): ThousandMeld[] {
    return [
        ...state.melds,
        ...groups.map((cards, index) => ({ id: String(state.melds.length + index + 1), memberId, cards })),
    ];
}

/** Laying down new groups or adding cards waits until the turn after the first lay-down. */
function requireLaidDownEarlier(state: ThousandMatchState, memberId: string) {
    const laidDownTurn = state.laidDownTurns[memberId];

    if (laidDownTurn === undefined) {
        throw new ConflictException('Lay down your three trios first.', {
            errorCode: THOUSAND_ERROR_CODES.laidDownRequired,
        });
    }
    if (laidDownTurn === state.turnNumber) {
        throw new ConflictException('You can add cards or groups from your next turn.', {
            errorCode: THOUSAND_ERROR_CODES.laidDownThisTurn,
        });
    }
}

/**
 * The first lay-down: exactly three trios of exactly three cards, each three of a
 * kind or a pair plus one wildcard. Nobody can lay down during the first lap.
 */
export function layDownInitialMeld(
    state: ThousandMatchState, memberId: string, expectedRevision: number, groups: readonly string[][],
): ThousandMatchState {
    requireTurnStep(state, memberId, expectedRevision, THOUSAND_TURN_STEP.play);

    if (state.laidDownTurns[memberId] !== undefined) {
        throw new ConflictException('You already laid down.', { errorCode: THOUSAND_ERROR_CODES.alreadyLaidDown });
    }
    if (isThousandFirstLap(state.turnNumber, state.players.length)) {
        throw new ConflictException('Nobody can lay down during the first lap.', {
            errorCode: THOUSAND_ERROR_CODES.firstLap,
        });
    }

    const { cards, rest } = takeFromHand(state, memberId, groups.flat());
    const cardsById = new Map(cards.map((card) => [card.id, card]));
    const trios = groups.map((group) => group.flatMap((id) => cardsById.get(id) ?? []));

    if (
        trios.length !== THOUSAND_INITIAL_MELD_GROUP_COUNT
        || trios.some((trio) => getThousandGroupProblem(trio, THOUSAND_MIN_GROUP_SIZE) !== null)
    ) {
        throw new BadRequestException('Lay down exactly three trios: three of a kind or a pair plus one wildcard.', {
            errorCode: THOUSAND_ERROR_CODES.initialMeldInvalid,
        });
    }

    const next = {
        ...state,
        revision: state.revision + 1,
        hands: { ...state.hands, [memberId]: rest },
        melds: appendMelds(state, memberId, trios),
        laidDownTurns: { ...state.laidDownTurns, [memberId]: state.turnNumber },
    };

    return finishIfHandEmpty(next, memberId);
}

/** After the first lay-down, any group of one rank with three or more cards and at most one wildcard. */
export function layDownGroup(
    state: ThousandMatchState, memberId: string, expectedRevision: number, cardIds: readonly string[],
): ThousandMatchState {
    requireTurnStep(state, memberId, expectedRevision, THOUSAND_TURN_STEP.play);
    requireLaidDownEarlier(state, memberId);

    const { cards, rest } = takeFromHand(state, memberId, cardIds);

    if (getThousandGroupProblem(cards) !== null) {
        throw new BadRequestException('Lay down three or more cards of one rank with at most one wildcard.', {
            errorCode: THOUSAND_ERROR_CODES.groupInvalid,
        });
    }

    const next = {
        ...state,
        revision: state.revision + 1,
        hands: { ...state.hands, [memberId]: rest },
        melds: appendMelds(state, memberId, [cards]),
    };

    return finishIfHandEmpty(next, memberId);
}

/** Adds cards to any player's group on the table, keeping one rank and at most one wildcard. */
export function addToMeld(
    state: ThousandMatchState, memberId: string, expectedRevision: number, meldId: string, cardIds: readonly string[],
): ThousandMatchState {
    requireTurnStep(state, memberId, expectedRevision, THOUSAND_TURN_STEP.play);
    requireLaidDownEarlier(state, memberId);

    const meld = state.melds.find(({ id }) => id === meldId);

    if (!meld) {
        throw new BadRequestException('Choose a group on the table.', { errorCode: THOUSAND_ERROR_CODES.meldNotFound });
    }

    const { cards, rest } = takeFromHand(state, memberId, cardIds);
    const extended = [...meld.cards, ...cards];

    if (getThousandGroupProblem(extended) !== null) {
        throw new BadRequestException('Add cards of the same rank, with at most one wildcard per group.', {
            errorCode: THOUSAND_ERROR_CODES.groupInvalid,
        });
    }

    const next = {
        ...state,
        revision: state.revision + 1,
        hands: { ...state.hands, [memberId]: rest },
        melds: state.melds.map((entry) => entry === meld ? { ...entry, cards: extended } : entry),
    };

    return finishIfHandEmpty(next, memberId);
}
