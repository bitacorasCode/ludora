// Two standard decks, each with two jokers.
export const THOUSAND_DECK_COUNT = 2;
export const THOUSAND_JOKERS_PER_DECK = 2;
export const THOUSAND_HAND_SIZE = 12;

export const THOUSAND_SUITS = Object.freeze(['clubs', 'diamonds', 'hearts', 'spades']);

// Ascending order. Jokers rank above the ace when drawing for the first turn.
export const THOUSAND_RANKS = Object.freeze(['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']);
export const THOUSAND_JOKER_RANK = 'joker';

export const THOUSAND_MATCH_PHASE = Object.freeze({
    firstPlayerDraw: 'first-player-draw',
    playing: 'playing',
    finished: 'finished',
});

// Every turn starts by drawing. Laying down and adding cards happen during `play`,
// which ends with a discard.
export const THOUSAND_TURN_STEP = Object.freeze({
    draw: 'draw',
    play: 'play',
});

// The first time players lay down, they lay down exactly this many trios of
// exactly this many cards. Later groups can be larger.
export const THOUSAND_INITIAL_MELD_GROUP_COUNT = 3;
export const THOUSAND_MIN_GROUP_SIZE = 3;
export const THOUSAND_MAX_WILDCARDS_PER_GROUP = 1;

export const THOUSAND_GROUP_PROBLEM = Object.freeze({
    mixedRanks: 'mixed-ranks',
    tooFewCards: 'too-few-cards',
    tooManyCards: 'too-many-cards',
    tooManyWildcards: 'too-many-wildcards',
});

export const THOUSAND_DRAW_SOURCE = Object.freeze({
    stock: 'stock',
    discardPile: 'discard-pile',
});

export const THOUSAND_ERROR_CODES = Object.freeze({
    alreadyLaidDown: 'THOUSAND_ALREADY_LAID_DOWN',
    cardNotInHand: 'THOUSAND_CARD_NOT_IN_HAND',
    discardPileEmpty: 'THOUSAND_DISCARD_PILE_EMPTY',
    discardRequired: 'THOUSAND_DISCARD_REQUIRED',
    drawRequired: 'THOUSAND_DRAW_REQUIRED',
    firstLap: 'THOUSAND_FIRST_LAP',
    groupInvalid: 'THOUSAND_GROUP_INVALID',
    initialMeldInvalid: 'THOUSAND_INITIAL_MELD_INVALID',
    laidDownRequired: 'THOUSAND_LAID_DOWN_REQUIRED',
    laidDownThisTurn: 'THOUSAND_LAID_DOWN_THIS_TURN',
    meldNotFound: 'THOUSAND_MELD_NOT_FOUND',
    stateChanged: 'THOUSAND_STATE_CHANGED',
    stockEmpty: 'THOUSAND_STOCK_EMPTY',
    turnRequired: 'THOUSAND_TURN_REQUIRED',
});

export function isThousandJoker(card) {
    return card.rank === THOUSAND_JOKER_RANK;
}

// Red aces are wildcards like jokers; black aces are ordinary cards.
const THOUSAND_WILDCARD_ACE_SUITS = Object.freeze(['diamonds', 'hearts']);
const THOUSAND_ACE_RANK = 'A';

export function isThousandRedAce(card) {
    return card.rank === THOUSAND_ACE_RANK && THOUSAND_WILDCARD_ACE_SUITS.includes(card.suit);
}

export function isThousandWildcard(card) {
    return isThousandJoker(card) || isThousandRedAce(card);
}

/** Higher values win the draw that decides who plays first; suits do not matter. */
export function getFirstPlayerDrawValue(card) {
    return isThousandJoker(card) ? THOUSAND_RANKS.length : THOUSAND_RANKS.indexOf(card.rank);
}

/**
 * Explains why cards do not form a group, or returns null when they do. A group
 * has cards of one rank and at most one wildcard. Pass `exactSize` for the trios
 * of the first lay-down.
 */
export function getThousandGroupProblem(cards, exactSize) {
    if (cards.length < THOUSAND_MIN_GROUP_SIZE) return THOUSAND_GROUP_PROBLEM.tooFewCards;
    if (exactSize !== undefined && cards.length > exactSize) return THOUSAND_GROUP_PROBLEM.tooManyCards;

    const naturals = cards.filter((card) => !isThousandWildcard(card));

    if (cards.length - naturals.length > THOUSAND_MAX_WILDCARDS_PER_GROUP) return THOUSAND_GROUP_PROBLEM.tooManyWildcards;
    if (new Set(naturals.map(({ rank }) => rank)).size > 1) return THOUSAND_GROUP_PROBLEM.mixedRanks;

    return null;
}

/** True during each player's first turn, when nobody may lay down yet. */
export function isThousandFirstLap(turnNumber, playerCount) {
    return turnNumber <= playerCount;
}
