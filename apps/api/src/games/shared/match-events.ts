import { z } from 'zod';

export const MATCH_UPDATES_CHANNEL = 'match_updates';

export const matchUpdateSchema = z.object({
    roomId: z.uuid(),
    matchId: z.uuid(),
    revision: z.int().nonnegative(),
});

export type MatchUpdate = z.infer<typeof matchUpdateSchema>;
