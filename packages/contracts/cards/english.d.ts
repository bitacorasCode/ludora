export const ENGLISH_SUITS: readonly ['clubs', 'diamonds', 'hearts', 'spades'];
export const ENGLISH_RANKS: readonly ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const ENGLISH_ACE_RANK: 'A';
export const ENGLISH_JOKER_RANK: 'joker';
export const ENGLISH_RED_SUITS: readonly ['diamonds', 'hearts'];
export const ENGLISH_STANDARD_DECK_SIZE: number;

export type EnglishSuit = (typeof ENGLISH_SUITS)[number];
export type EnglishRank = (typeof ENGLISH_RANKS)[number];

/** IDs tell apart identical cards when a game uses several decks. */
export type EnglishCard =
    | { id: string; rank: EnglishRank; suit: EnglishSuit }
    | { id: string; rank: typeof ENGLISH_JOKER_RANK; suit: null };

export declare function isEnglishJoker(card: EnglishCard): card is Extract<EnglishCard, { suit: null }>;
/** Diamonds and hearts. Jokers are neither red nor black. */
export declare function isEnglishRedCard(card: EnglishCard): boolean;
