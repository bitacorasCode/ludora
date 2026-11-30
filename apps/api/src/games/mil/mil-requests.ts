import { MIL_DRAW_SOURCE } from '@ludora/contracts/games/mil';
import { z } from 'zod';

import { guestRoomAccessSchema, roomMemberSchema } from '../../rooms/room-requests.js';

// Card IDs look like `1-hearts-10` or `0-joker-1`.
const MAX_CARD_ID_LENGTH = 16;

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
    source: z.enum(MIL_DRAW_SOURCE),
});

export const discardCardSchema = turnRequestSchema.extend({
    cardId: z.string().min(1).max(MAX_CARD_ID_LENGTH),
});

export const guestFirstPlayerDrawSchema = firstPlayerDrawSchema.extend(guestRoomAccessSchema.shape);
export const guestDrawCardsSchema = drawCardsSchema.extend(guestRoomAccessSchema.shape);
export const guestDiscardCardSchema = discardCardSchema.extend(guestRoomAccessSchema.shape);

export type MilMatchMemberDto = z.infer<typeof matchMemberSchema>;
export type FirstPlayerDrawDto = z.infer<typeof firstPlayerDrawSchema>;
export type GuestFirstPlayerDrawDto = z.infer<typeof guestFirstPlayerDrawSchema>;
export type DrawCardsDto = z.infer<typeof drawCardsSchema>;
export type GuestDrawCardsDto = z.infer<typeof guestDrawCardsSchema>;
export type DiscardCardDto = z.infer<typeof discardCardSchema>;
export type GuestDiscardCardDto = z.infer<typeof guestDiscardCardSchema>;
