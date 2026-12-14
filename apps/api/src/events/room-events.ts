import { z } from 'zod';

export const ROOM_EVENTS_CHANNEL = 'room_events';

export const ROOM_EVENT_KIND = {
    roomChanged: 'room-changed',
    matchChanged: 'match-changed',
} as const;

/** Notices only name what changed; clients read their own view of it afterwards. */
export const roomEventSchema = z.discriminatedUnion('kind', [
    z.object({ kind: z.literal(ROOM_EVENT_KIND.roomChanged), roomId: z.uuid() }),
    z.object({
        kind: z.literal(ROOM_EVENT_KIND.matchChanged),
        roomId: z.uuid(),
        matchId: z.uuid(),
        revision: z.int().nonnegative(),
    }),
]);

export type RoomEvent = z.infer<typeof roomEventSchema>;
export type MatchChangedEvent = Extract<RoomEvent, { kind: typeof ROOM_EVENT_KIND.matchChanged }>;
