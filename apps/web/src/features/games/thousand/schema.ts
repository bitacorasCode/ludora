import {
    THOUSAND_DRAW_SOURCE,
    THOUSAND_INITIAL_MELD_GROUP_COUNT,
    THOUSAND_JOKER_RANK,
    THOUSAND_MATCH_PHASE,
    THOUSAND_MIN_GROUP_SIZE,
    THOUSAND_RANKS,
    THOUSAND_SUITS,
    THOUSAND_TURN_STEP,
    type ThousandCard,
    type ThousandMatchView,
} from '@ludora/contracts/games/thousand';
import { z } from 'zod';

const revisionSchema = z.int().nonnegative();
const roundSchema = z.int().positive();
const cardIdSchema = z.string().min(1);

const thousandCardSchema = z.union([
    z.object({ id: cardIdSchema, rank: z.enum(THOUSAND_RANKS), suit: z.enum(THOUSAND_SUITS) }),
    z.object({ id: cardIdSchema, rank: z.literal(THOUSAND_JOKER_RANK), suit: z.null() }),
]) satisfies z.ZodType<ThousandCard>;

export const thousandMatchViewSchema = z.object({
    players: z.array(z.object({
        memberId: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        handCount: z.int().nonnegative(),
        laidDownTurn: z.int().positive().nullable(),
    })),
    revision: revisionSchema,
    phase: z.enum(THOUSAND_MATCH_PHASE),
    turnNumber: z.int().nonnegative(),
    melds: z.array(z.object({ id: z.string().min(1), memberId: z.uuid(), cards: z.array(thousandCardSchema) })),
    winnerId: z.uuid().nullable(),
    firstPlayerDraw: z.object({
        round: roundSchema,
        eligibleMemberIds: z.array(z.uuid()),
        draws: z.array(z.object({ memberId: z.uuid(), round: roundSchema, card: thousandCardSchema })),
    }),
    firstPlayerId: z.uuid().nullable(),
    dealerId: z.uuid().nullable(),
    stockCount: z.int().nonnegative(),
    discardPile: z.array(thousandCardSchema),
    hand: z.array(thousandCardSchema),
    turn: z.object({ memberId: z.uuid(), step: z.enum(THOUSAND_TURN_STEP) }).nullable(),
    lastDraw: z.object({
        memberId: z.uuid(),
        source: z.enum(THOUSAND_DRAW_SOURCE),
        cardCount: z.int().positive(),
    }).nullable(),
    drawnCardIds: z.array(cardIdSchema),
}) satisfies z.ZodType<ThousandMatchView>;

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
    source: z.enum(THOUSAND_DRAW_SOURCE),
});

export const discardCardRequestSchema = turnRequestSchema.extend({
    cardId: cardIdSchema,
});

export const initialMeldRequestSchema = turnRequestSchema.extend({
    groups: z.array(z.array(cardIdSchema).length(THOUSAND_MIN_GROUP_SIZE)).length(THOUSAND_INITIAL_MELD_GROUP_COUNT),
});

export const layDownGroupRequestSchema = turnRequestSchema.extend({
    cardIds: z.array(cardIdSchema).min(THOUSAND_MIN_GROUP_SIZE),
});

export const addToMeldRequestSchema = turnRequestSchema.extend({
    meldId: z.string().min(1),
    cardIds: z.array(cardIdSchema).min(1),
});
