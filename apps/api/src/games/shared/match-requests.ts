import { z } from 'zod';

import { type GuestRoomAccessDto, guestRoomAccessSchema, roomMemberSchema } from '../../rooms/room-requests.js';

/** Identifies the acting member and the match a move targets. */
export const matchMemberSchema = roomMemberSchema.extend({
    matchId: z.uuid().toLowerCase(),
});

/** A move made during a turn, checked against the match revision the player saw. */
export const matchTurnSchema = matchMemberSchema.extend({
    expectedRevision: z.int().nonnegative(),
});

/** The same move sent by a guest, who also proves room access with their credential. */
export function withGuestAccess<TShape extends z.ZodRawShape>(schema: z.ZodObject<TShape>) {
    return schema.extend(guestRoomAccessSchema.shape);
}

export type MatchMemberDto = z.infer<typeof matchMemberSchema>;
export type MatchTurnDto = z.infer<typeof matchTurnSchema>;
export type GuestMoveDto<TMove> = TMove & GuestRoomAccessDto;
