'use server';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';

import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { roomGuestNameSchema, roomIdSchema, roomInviteCodeSchema, type RoomViewer, roomViewerSchema } from './schema';
import { ensureRoomGuestCredential, getRoomGuestCredential } from './server/guest-cookie';
import {
    assignRoomHost,
    changeRoomInvite,
    createRoom,
    joinGuestRoom,
    joinUserRoom,
    kickRoomMember,
    leaveRoomMember,
} from './server/rooms-api';

const invalidRoomRequest = {
    status: OPERATION_STATUS.error,
    error: { errorCode: API_ERROR_CODES.invalidRequest },
};

export async function createPrivateRoom() {
    return createRoom();
}

export async function joinRoomWithAccount(inviteCode: string) {
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!code.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: ROOM_ERROR_CODES.invitationInvalid } };
    }

    return joinUserRoom(code.data);
}

export async function prepareRoomGuest() {
    // Commit the credential to the browser before trying to reserve a seat.
    await ensureRoomGuestCredential();
}

export async function joinRoomAsGuest(inviteCode: string, guestName: string) {
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!code.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: ROOM_ERROR_CODES.invitationInvalid } };
    }

    const name = roomGuestNameSchema.safeParse(guestName);
    const credential = await getRoomGuestCredential();

    if (!name.success || !credential) {
        return { status: OPERATION_STATUS.error, error: { errorCode: API_ERROR_CODES.invalidRequest } };
    }

    return joinGuestRoom(code.data, credential, name.data);
}

export async function leaveRoom(roomId: string, viewer: RoomViewer) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomViewerSchema.safeParse(viewer);

    if (!room.success || !member.success) return invalidRoomRequest;

    return leaveRoomMember(room.data, member.data);
}

export async function transferRoomHost(roomId: string, memberId: string, targetMemberId: string) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomIdSchema.safeParse(memberId);
    const target = roomIdSchema.safeParse(targetMemberId);

    if (!room.success || !member.success || !target.success) return invalidRoomRequest;

    return assignRoomHost(room.data, member.data, target.data);
}

export async function removeRoomPlayer(roomId: string, memberId: string, targetMemberId: string) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomIdSchema.safeParse(memberId);
    const target = roomIdSchema.safeParse(targetMemberId);

    if (!room.success || !member.success || !target.success) return invalidRoomRequest;

    return kickRoomMember(room.data, member.data, target.data);
}

export async function regenerateRoomInvite(roomId: string, memberId: string, inviteCode: string) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomIdSchema.safeParse(memberId);
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!room.success || !member.success || !code.success) return invalidRoomRequest;

    return changeRoomInvite(room.data, member.data, code.data);
}
