import { z } from 'zod';

import { type GuestRoomAccessDto, guestRoomAccessSchema, roomMemberSchema } from '../../rooms/room-requests.js';

export const matchMemberSchema = roomMemberSchema.extend({
    matchId: z.uuid().toLowerCase(),
});

/** A move made during a turn, checked against the match revision the player saw. */
export const matchTurnSchema = matchMemberSchema.extend({
    expectedRevision: z.int().nonnegative(),
});

export function withGuestAccess<TShape extends z.ZodRawShape>(schema: z.ZodObject<TShape>) {
    return schema.extend(guestRoomAccessSchema.shape);
}

export type MatchMemberDto = z.infer<typeof matchMemberSchema>;
export type MatchTurnDto = z.infer<typeof matchTurnSchema>;
export type GuestMoveDto<TMove> = TMove & GuestRoomAccessDto;
