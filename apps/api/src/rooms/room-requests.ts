import { ROOM_RESUME_LIMIT } from '@ludora/contracts/rooms';
import { z } from 'zod';

const roomInvitationSchema = z.strictObject({
    inviteCode: z.uuidv4(),
});

export const guestRoomAccessSchema = z.strictObject({
    guestCredential: z.uuidv4(),
});

export const joinGuestRoomSchema = roomInvitationSchema.extend(guestRoomAccessSchema.shape);
export const joinRoomSchema = joinGuestRoomSchema.partial({ guestCredential: true });
export const guestActiveRoomsSchema = guestRoomAccessSchema.extend({
    roomIds: z.array(z.uuid().toLowerCase()).min(1).max(ROOM_RESUME_LIMIT),
});

export const roomMemberSchema = z.strictObject({
    memberId: z.uuid().toLowerCase(),
});

export const guestRoomMemberSchema = roomMemberSchema.extend(guestRoomAccessSchema.shape);

export const roomMemberTargetSchema = roomMemberSchema.extend({
    targetMemberId: z.uuid().toLowerCase(),
});

export const rotateRoomInviteSchema = roomMemberSchema.extend(roomInvitationSchema.shape);

export const selectRoomGameSchema = roomMemberSchema.extend({
    gameId: z.string().min(1),
});

export type JoinRoomDto = z.infer<typeof joinRoomSchema>;
export type JoinGuestRoomDto = z.infer<typeof joinGuestRoomSchema>;
export type GuestRoomAccessDto = z.infer<typeof guestRoomAccessSchema>;
export type GuestActiveRoomsDto = z.infer<typeof guestActiveRoomsSchema>;
export type RoomMemberDto = z.infer<typeof roomMemberSchema>;
export type GuestRoomMemberDto = z.infer<typeof guestRoomMemberSchema>;
export type RoomMemberTargetDto = z.infer<typeof roomMemberTargetSchema>;
export type RotateRoomInviteDto = z.infer<typeof rotateRoomInviteSchema>;
export type SelectRoomGameDto = z.infer<typeof selectRoomGameSchema>;
