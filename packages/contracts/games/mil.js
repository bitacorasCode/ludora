// Two standard decks, each with two jokers.
export const MIL_DECK_COUNT = 2;
export const MIL_JOKERS_PER_DECK = 2;
export const MIL_HAND_SIZE = 12;

export const MIL_SUITS = Object.freeze(['clubs', 'diamonds', 'hearts', 'spades']);

// Ascending order. Jokers rank above the ace when drawing for the first turn.
export const MIL_RANKS = Object.freeze(['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']);
export const MIL_JOKER_RANK = 'joker';

export const MIL_MATCH_PHASE = Object.freeze({
    firstPlayerDraw: 'first-player-draw',
    playing: 'playing',
});

export const MIL_TURN_STEP = Object.freeze({
    draw: 'draw',
    discard: 'discard',
});

export const MIL_DRAW_SOURCE = Object.freeze({
    stock: 'stock',
    discardPile: 'discard-pile',
});

export const MIL_ERROR_CODES = Object.freeze({
    cardNotInHand: 'MIL_CARD_NOT_IN_HAND',
    discardPileEmpty: 'MIL_DISCARD_PILE_EMPTY',
    discardRequired: 'MIL_DISCARD_REQUIRED',
    drawRequired: 'MIL_DRAW_REQUIRED',
    stateChanged: 'MIL_STATE_CHANGED',
    stockEmpty: 'MIL_STOCK_EMPTY',
    turnRequired: 'MIL_TURN_REQUIRED',
});

export function isMilJoker(card) {
    return card.rank === MIL_JOKER_RANK;
}

// Red aces are wildcards like jokers; black aces are ordinary cards.
const MIL_WILDCARD_ACE_SUITS = Object.freeze(['diamonds', 'hearts']);
const MIL_ACE_RANK = 'A';

export function isMilRedAce(card) {
    return card.rank === MIL_ACE_RANK && MIL_WILDCARD_ACE_SUITS.includes(card.suit);
}

export function isMilWildcard(card) {
    return isMilJoker(card) || isMilRedAce(card);
}

/** Higher values win the draw that decides who plays first; suits do not matter. */
export function getFirstPlayerDrawValue(card) {
    return isMilJoker(card) ? MIL_RANKS.length : MIL_RANKS.indexOf(card.rank);
}
