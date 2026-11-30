import {
    MIL_DRAW_SOURCE,
    MIL_JOKER_RANK,
    MIL_MATCH_PHASE,
    MIL_RANKS,
    MIL_SUITS,
    MIL_TURN_STEP,
    type MilCard,
    type MilMatchView,
} from '@ludora/contracts/games/mil';
import { z } from 'zod';

const revisionSchema = z.int().nonnegative();
const roundSchema = z.int().positive();
const cardIdSchema = z.string().min(1);

const milCardSchema = z.union([
    z.object({ id: cardIdSchema, rank: z.enum(MIL_RANKS), suit: z.enum(MIL_SUITS) }),
    z.object({ id: cardIdSchema, rank: z.literal(MIL_JOKER_RANK), suit: z.null() }),
]) satisfies z.ZodType<MilCard>;

export const milMatchViewSchema = z.object({
    players: z.array(z.object({
        memberId: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        handCount: z.int().nonnegative(),
    })),
    revision: revisionSchema,
    phase: z.enum(MIL_MATCH_PHASE),
    firstPlayerDraw: z.object({
        round: roundSchema,
        eligibleMemberIds: z.array(z.uuid()),
        draws: z.array(z.object({ memberId: z.uuid(), round: roundSchema, card: milCardSchema })),
    }),
    firstPlayerId: z.uuid().nullable(),
    dealerId: z.uuid().nullable(),
    stockCount: z.int().nonnegative(),
    discardPile: z.array(milCardSchema),
    hand: z.array(milCardSchema),
    turn: z.object({ memberId: z.uuid(), step: z.enum(MIL_TURN_STEP) }).nullable(),
    lastDraw: z.object({
        memberId: z.uuid(),
        source: z.enum(MIL_DRAW_SOURCE),
        cardCount: z.int().positive(),
    }).nullable(),
    drawnCardIds: z.array(cardIdSchema),
}) satisfies z.ZodType<MilMatchView>;

const matchRequestSchema = z.object({
    roomId: z.uuid(),
    matchId: z.uuid(),
});

const turnRequestSchema = matchRequestSchema.extend({
    expectedRevision: revisionSchema,
});

export const firstPlayerDrawRequestSchema = matchRequestSchema.extend({
    round: roundSchema,
});

export const drawCardsRequestSchema = turnRequestSchema.extend({
    source: z.enum(MIL_DRAW_SOURCE),
});

export const discardCardRequestSchema = turnRequestSchema.extend({
    cardId: cardIdSchema,
});
