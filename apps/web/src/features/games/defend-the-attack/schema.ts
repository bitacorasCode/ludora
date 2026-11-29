import {
    DEFEND_THE_ATTACK_TERRITORY_IDS,
    MATCH_PLAYER_COLORS,
    type MatchOpening,
    type MatchPlayerColor,
    OPENING_DIE_SIDES,
} from '@ludora/contracts/games/defend-the-attack';
import { z } from 'zod';

const territoryIdSchema = z.enum(DEFEND_THE_ATTACK_TERRITORY_IDS);
const playerColorSchema = z.enum(Object.keys(MATCH_PLAYER_COLORS) as MatchPlayerColor[]);

export const matchOpeningSchema = z.object({
    players: z.array(z.object({
        memberId: z.uuid(),
        name: z.string().nullable(),
        guestNumber: z.int().positive().nullable(),
        color: playerColorSchema.nullable(),
    })),
    eligibleMemberIds: z.array(z.uuid()),
    rolls: z.array(z.object({ memberId: z.uuid(), round: z.int().positive(), value: z.int().positive().max(OPENING_DIE_SIDES) })),
    round: z.int().positive(),
    revision: z.int().nonnegative(),
    firstPlayerId: z.uuid().nullable(),
    initialPlacementMemberId: z.uuid().nullable(),
    territories: z.array(z.object({ territoryId: territoryIdSchema, memberId: z.uuid(), armies: z.int().positive() })),
}) satisfies z.ZodType<MatchOpening>;

const matchRequestSchema = z.object({
    roomId: z.uuid(),
    matchId: z.uuid(),
});

export const openingColorSchema = matchRequestSchema.extend({
    color: playerColorSchema,
});

export const openingRollSchema = matchRequestSchema.extend({
    round: z.int().positive(),
});

export const initialPlacementSchema = matchRequestSchema.extend({
    placements: z.array(z.object({ territoryId: territoryIdSchema, armies: z.int().positive() }))
        .min(1).max(DEFEND_THE_ATTACK_TERRITORY_IDS.length),
});
