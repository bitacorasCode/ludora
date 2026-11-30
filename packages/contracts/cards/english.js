// The English (French-suited) deck shared by card games.
export const ENGLISH_SUITS = Object.freeze(['clubs', 'diamonds', 'hearts', 'spades']);

// Ascending order, with the ace above the king.
export const ENGLISH_RANKS = Object.freeze(['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A']);
export const ENGLISH_ACE_RANK = 'A';
export const ENGLISH_JOKER_RANK = 'joker';

export const ENGLISH_RED_SUITS = Object.freeze(['diamonds', 'hearts']);

/** Cards in one deck without jokers. */
export const ENGLISH_STANDARD_DECK_SIZE = ENGLISH_SUITS.length * ENGLISH_RANKS.length;

export function isEnglishJoker(card) {
    return card.rank === ENGLISH_JOKER_RANK;
}

export function isEnglishRedCard(card) {
    return ENGLISH_RED_SUITS.includes(card.suit);
}
