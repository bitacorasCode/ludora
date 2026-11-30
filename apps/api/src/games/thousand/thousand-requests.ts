import {
    THOUSAND_DECK_COUNT,
    THOUSAND_DRAW_SOURCE,
    THOUSAND_INITIAL_MELD_GROUP_COUNT,
    THOUSAND_JOKERS_PER_DECK,
    THOUSAND_MIN_GROUP_SIZE,
    THOUSAND_RANKS,
    THOUSAND_SUITS,
} from '@ludora/contracts/games/thousand';
import { z } from 'zod';

import { guestRoomAccessSchema, roomMemberSchema } from '../../rooms/room-requests.js';

// Card IDs look like `1-hearts-10` or `0-joker-1`.
const MAX_CARD_ID_LENGTH = 16;
// No request can name more cards than the decks hold.
const TOTAL_CARD_COUNT = THOUSAND_DECK_COUNT * (THOUSAND_SUITS.length * THOUSAND_RANKS.length + THOUSAND_JOKERS_PER_DECK);

const cardIdSchema = z.string().min(1).max(MAX_CARD_ID_LENGTH);
const cardIdsSchema = z.array(cardIdSchema).min(1).max(TOTAL_CARD_COUNT);

const matchMemberSchema = roomMemberSchema.extend({
    matchId: z.uuid().toLowerCase(),
});

export const firstPlayerDrawSchema = matchMemberSchema.extend({
    round: z.int().positive(),
});

const turnRequestSchema = matchMemberSchema.extend({
    expectedRevision: z.int().nonnegative(),
});

export const drawCardsSchema = turnRequestSchema.extend({
    source: z.enum(THOUSAND_DRAW_SOURCE),
});

export const discardCardSchema = turnRequestSchema.extend({
    cardId: cardIdSchema,
});

export const initialMeldSchema = turnRequestSchema.extend({
    groups: z.array(z.array(cardIdSchema).length(THOUSAND_MIN_GROUP_SIZE)).length(THOUSAND_INITIAL_MELD_GROUP_COUNT),
});

export const layDownGroupSchema = turnRequestSchema.extend({
    cardIds: cardIdsSchema.min(THOUSAND_MIN_GROUP_SIZE),
});

export const addToMeldSchema = turnRequestSchema.extend({
    meldId: z.string().min(1).max(MAX_CARD_ID_LENGTH),
    cardIds: cardIdsSchema,
});

export const guestFirstPlayerDrawSchema = firstPlayerDrawSchema.extend(guestRoomAccessSchema.shape);
export const guestDrawCardsSchema = drawCardsSchema.extend(guestRoomAccessSchema.shape);
export const guestInitialMeldSchema = initialMeldSchema.extend(guestRoomAccessSchema.shape);
export const guestLayDownGroupSchema = layDownGroupSchema.extend(guestRoomAccessSchema.shape);
export const guestAddToMeldSchema = addToMeldSchema.extend(guestRoomAccessSchema.shape);
export const guestDiscardCardSchema = discardCardSchema.extend(guestRoomAccessSchema.shape);

export type ThousandMatchMemberDto = z.infer<typeof matchMemberSchema>;
export type FirstPlayerDrawDto = z.infer<typeof firstPlayerDrawSchema>;
export type GuestFirstPlayerDrawDto = z.infer<typeof guestFirstPlayerDrawSchema>;
export type DrawCardsDto = z.infer<typeof drawCardsSchema>;
export type GuestDrawCardsDto = z.infer<typeof guestDrawCardsSchema>;
export type DiscardCardDto = z.infer<typeof discardCardSchema>;
export type GuestDiscardCardDto = z.infer<typeof guestDiscardCardSchema>;
export type InitialMeldDto = z.infer<typeof initialMeldSchema>;
export type GuestInitialMeldDto = z.infer<typeof guestInitialMeldSchema>;
export type LayDownGroupDto = z.infer<typeof layDownGroupSchema>;
export type GuestLayDownGroupDto = z.infer<typeof guestLayDownGroupSchema>;
export type AddToMeldDto = z.infer<typeof addToMeldSchema>;
export type GuestAddToMeldDto = z.infer<typeof guestAddToMeldSchema>;
