import { ROOM_GUEST_NAME_MAX_LENGTH } from '@ludora/contracts/rooms';
import { z } from 'zod';

export const joinRoomSchema = z.strictObject({
    inviteCode: z.uuidv4(),
});

export const guestRoomAccessSchema = z.strictObject({
    guestCredential: z.uuidv4(),
});

export const joinGuestRoomSchema = joinRoomSchema.extend(guestRoomAccessSchema.shape).extend({
    guestName: z.string().trim().min(1).max(ROOM_GUEST_NAME_MAX_LENGTH),
});

export type JoinRoomDto = z.infer<typeof joinRoomSchema>;
export type JoinGuestRoomDto = z.infer<typeof joinGuestRoomSchema>;
export type GuestRoomAccessDto = z.infer<typeof guestRoomAccessSchema>;
