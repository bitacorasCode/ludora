import { findGameDefinition, type GameId } from '@ludora/contracts/games';
import { z } from 'zod';

export const gameIdSchema = z.custom<GameId>(
    (value) => typeof value === 'string' && findGameDefinition(value) !== undefined,
);

/** Identifies the room and match a move targets. */
export const matchRequestSchema = z.object({
    roomId: z.uuid(),
    matchId: z.uuid(),
});

/** A move made during a turn, checked against the match revision the player saw. */
export const matchTurnRequestSchema = matchRequestSchema.extend({
    expectedRevision: z.int().nonnegative(),
});
