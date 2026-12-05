import type { EnglishCard } from '../cards/english.js';

export const THOUSAND_DECK_COUNT: 2;
export const THOUSAND_JOKERS_PER_DECK: 2;
export const THOUSAND_HAND_SIZE: 12;

/** Thousand plays with English cards; the alias keeps game signatures readable. */
export type ThousandCard = EnglishCard;

export const THOUSAND_MATCH_PHASE: Readonly<{ firstPlayerDraw: 'first-player-draw'; playing: 'playing'; finished: 'finished' }>;
export const THOUSAND_TURN_STEP: Readonly<{ draw: 'draw'; play: 'play' }>;
export const THOUSAND_DRAW_SOURCE: Readonly<{ stock: 'stock'; discardPile: 'discard-pile' }>;

export type ThousandMatchPhase = (typeof THOUSAND_MATCH_PHASE)[keyof typeof THOUSAND_MATCH_PHASE];
export type ThousandTurnStep = (typeof THOUSAND_TURN_STEP)[keyof typeof THOUSAND_TURN_STEP];
export type ThousandDrawSource = (typeof THOUSAND_DRAW_SOURCE)[keyof typeof THOUSAND_DRAW_SOURCE];

export const THOUSAND_INITIAL_MELD_GROUP_COUNT: 3;
export const THOUSAND_MIN_GROUP_SIZE: 3;
export const THOUSAND_MAX_WILDCARDS_PER_GROUP: 1;

export const THOUSAND_GROUP_PROBLEM: Readonly<{
    mixedRanks: 'mixed-ranks';
    tooFewCards: 'too-few-cards';
    tooManyCards: 'too-many-cards';
    tooManyWildcards: 'too-many-wildcards';
}>;
export type ThousandGroupProblem = (typeof THOUSAND_GROUP_PROBLEM)[keyof typeof THOUSAND_GROUP_PROBLEM];

export const THOUSAND_MOVE_PATH: Readonly<{
    firstPlayerDraw: 'first-player';
    draw: 'draw';
    discard: 'discard';
    layDownInitial: 'meld/initial';
    layDownGroup: 'meld/group';
    addToMeld: 'meld/add';
}>;
export type ThousandMovePath = (typeof THOUSAND_MOVE_PATH)[keyof typeof THOUSAND_MOVE_PATH];

export const THOUSAND_ERROR_CODES: Readonly<{
    alreadyLaidDown: 'THOUSAND_ALREADY_LAID_DOWN';
    cardNotInHand: 'THOUSAND_CARD_NOT_IN_HAND';
    discardPileEmpty: 'THOUSAND_DISCARD_PILE_EMPTY';
    discardRequired: 'THOUSAND_DISCARD_REQUIRED';
    drawRequired: 'THOUSAND_DRAW_REQUIRED';
    firstLap: 'THOUSAND_FIRST_LAP';
    groupInvalid: 'THOUSAND_GROUP_INVALID';
    initialMeldInvalid: 'THOUSAND_INITIAL_MELD_INVALID';
    laidDownRequired: 'THOUSAND_LAID_DOWN_REQUIRED';
    laidDownThisTurn: 'THOUSAND_LAID_DOWN_THIS_TURN';
    meldNotFound: 'THOUSAND_MELD_NOT_FOUND';
    stateChanged: 'THOUSAND_STATE_CHANGED';
    stockEmpty: 'THOUSAND_STOCK_EMPTY';
    turnRequired: 'THOUSAND_TURN_REQUIRED';
}>;

export declare function isThousandRedAce(card: ThousandCard): boolean;
/** Jokers and red aces can stand in for other cards. */
export declare function isThousandWildcard(card: ThousandCard): boolean;
export declare function getFirstPlayerDrawValue(card: ThousandCard): number;
export declare function getThousandGroupProblem(
    cards: readonly ThousandCard[], exactSize?: number,
): ThousandGroupProblem | null;
export declare function isThousandFirstLap(turnNumber: number, playerCount: number): boolean;

export type ThousandPlayer = {
    memberId: string;
    name: string | null;
    guestNumber: number | null;
};

export type ThousandFirstPlayerDraw = { memberId: string; round: number; card: ThousandCard };

export type ThousandFirstPlayerDrawState = {
    round: number;
    eligibleMemberIds: string[];
    draws: ThousandFirstPlayerDraw[];
};

export type ThousandTurn = { memberId: string; step: ThousandTurnStep };

/** The most recent draw. Cards taken from the stock stay hidden from the other players. */
export type ThousandLastDraw = { memberId: string; source: ThousandDrawSource; cardCount: number };

/** A group of cards laid down on the table. Any player who has laid down can add to it. */
export type ThousandMeld = { id: string; memberId: string; cards: ThousandCard[] };

/** What one member may see: their own hand, card counts for everyone else, and the public piles. */
export type ThousandMatchView = {
    /** `laidDownTurn` is the turn number when the player first laid down, or null. */
    players: (ThousandPlayer & { handCount: number; laidDownTurn: number | null })[];
    revision: number;
    phase: ThousandMatchPhase;
    /** Starts at 1 with the first player's first turn. */
    turnNumber: number;
    melds: ThousandMeld[];
    winnerId: string | null;
    firstPlayerDraw: ThousandFirstPlayerDrawState;
    firstPlayerId: string | null;
    dealerId: string | null;
    stockCount: number;
    discardPile: ThousandCard[];
    hand: ThousandCard[];
    turn: ThousandTurn | null;
    lastDraw: ThousandLastDraw | null;
    /** Cards the viewer took on their latest draw; empty for everyone else. */
    drawnCardIds: string[];
};
