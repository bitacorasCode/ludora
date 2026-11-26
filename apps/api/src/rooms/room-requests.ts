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

export const leaveRoomSchema = z.strictObject({
    memberId: z.uuid().toLowerCase(),
});

export const leaveGuestRoomSchema = leaveRoomSchema.extend(guestRoomAccessSchema.shape);

export const roomMemberTargetSchema = leaveRoomSchema.extend({
    targetMemberId: z.uuid().toLowerCase(),
});

export const rotateRoomInviteSchema = leaveRoomSchema.extend(joinRoomSchema.shape);

export type JoinRoomDto = z.infer<typeof joinRoomSchema>;
export type JoinGuestRoomDto = z.infer<typeof joinGuestRoomSchema>;
export type GuestRoomAccessDto = z.infer<typeof guestRoomAccessSchema>;
export type LeaveRoomDto = z.infer<typeof leaveRoomSchema>;
export type LeaveGuestRoomDto = z.infer<typeof leaveGuestRoomSchema>;
export type RoomMemberTargetDto = z.infer<typeof roomMemberTargetSchema>;
export type RotateRoomInviteDto = z.infer<typeof rotateRoomInviteSchema>;
