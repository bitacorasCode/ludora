export const MIL_DECK_COUNT: 2;
export const MIL_JOKERS_PER_DECK: 2;
export const MIL_HAND_SIZE: 12;

export const MIL_SUITS: readonly ['clubs', 'diamonds', 'hearts', 'spades'];
export const MIL_RANKS: readonly ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const MIL_JOKER_RANK: 'joker';

export type MilSuit = (typeof MIL_SUITS)[number];
export type MilRank = (typeof MIL_RANKS)[number];

export type MilCard =
    | { id: string; rank: MilRank; suit: MilSuit }
    | { id: string; rank: typeof MIL_JOKER_RANK; suit: null };

export const MIL_MATCH_PHASE: Readonly<{ firstPlayerDraw: 'first-player-draw'; playing: 'playing' }>;
export const MIL_TURN_STEP: Readonly<{ draw: 'draw'; discard: 'discard' }>;
export const MIL_DRAW_SOURCE: Readonly<{ stock: 'stock'; discardPile: 'discard-pile' }>;

export type MilMatchPhase = (typeof MIL_MATCH_PHASE)[keyof typeof MIL_MATCH_PHASE];
export type MilTurnStep = (typeof MIL_TURN_STEP)[keyof typeof MIL_TURN_STEP];
export type MilDrawSource = (typeof MIL_DRAW_SOURCE)[keyof typeof MIL_DRAW_SOURCE];

export const MIL_ERROR_CODES: Readonly<{
    cardNotInHand: 'MIL_CARD_NOT_IN_HAND';
    discardPileEmpty: 'MIL_DISCARD_PILE_EMPTY';
    discardRequired: 'MIL_DISCARD_REQUIRED';
    drawRequired: 'MIL_DRAW_REQUIRED';
    stateChanged: 'MIL_STATE_CHANGED';
    stockEmpty: 'MIL_STOCK_EMPTY';
    turnRequired: 'MIL_TURN_REQUIRED';
}>;

export declare function isMilJoker(card: MilCard): boolean;
export declare function isMilRedAce(card: MilCard): boolean;
/** Jokers and red aces can stand in for other cards. */
export declare function isMilWildcard(card: MilCard): boolean;
export declare function getFirstPlayerDrawValue(card: MilCard): number;

export type MilPlayer = {
    memberId: string;
    name: string | null;
    guestNumber: number | null;
};

export type MilFirstPlayerDraw = { memberId: string; round: number; card: MilCard };

export type MilFirstPlayerDrawState = {
    round: number;
    eligibleMemberIds: string[];
    draws: MilFirstPlayerDraw[];
};

export type MilTurn = { memberId: string; step: MilTurnStep };

/** The most recent draw. Cards taken from the stock stay hidden from the other players. */
export type MilLastDraw = { memberId: string; source: MilDrawSource; cardCount: number };

/** What one member may see: their own hand, card counts for everyone else, and the public piles. */
export type MilMatchView = {
    players: (MilPlayer & { handCount: number })[];
    revision: number;
    phase: MilMatchPhase;
    firstPlayerDraw: MilFirstPlayerDrawState;
    firstPlayerId: string | null;
    dealerId: string | null;
    stockCount: number;
    discardPile: MilCard[];
    hand: MilCard[];
    turn: MilTurn | null;
    lastDraw: MilLastDraw | null;
    /** Cards the viewer took on their latest draw; empty for everyone else. */
    drawnCardIds: string[];
};
