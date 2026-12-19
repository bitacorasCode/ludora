'use server';

import type { GameId } from '@ludora/contracts/games';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';

import { gameIdSchema } from '@/features/games/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';
import { hasSessionCookie } from '@/lib/session';

import { roomIdSchema, roomInviteCodeSchema, type RoomViewer, roomViewerSchema } from './schema';
import { ensureRoomGuestCredential, getRoomGuestCredential, rememberGuestRoom } from './server/guest-cookie';
import {
    assignRoomHost,
    changeRoomInvite,
    createRoom,
    joinGuestRoom,
    joinUserRoom,
    kickRoomMember,
    leaveRoomMember,
    openEventStream,
    setRoomGame,
    startMatch,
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
    if (await hasSessionCookie()) return;

    // Commit the credential to the browser before trying to reserve a seat.
    await ensureRoomGuestCredential();
}

export async function joinRoomAsGuest(inviteCode: string) {
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!code.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: ROOM_ERROR_CODES.invitationInvalid } };
    }

    if (await hasSessionCookie()) return joinUserRoom(code.data);

    const credential = await getRoomGuestCredential();

    if (!credential) return invalidRoomRequest;

    const result = await joinGuestRoom(code.data, credential);
    if (result.status === OPERATION_STATUS.success) await rememberGuestRoom(result.data.id);

    return result;
}

export async function leaveRoom(roomId: string, viewer: RoomViewer) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomViewerSchema.safeParse(viewer);

    if (!room.success || !member.success) return invalidRoomRequest;

    return leaveRoomMember(room.data, member.data);
}

export async function connectRoomEvents(roomId: string, viewer: RoomViewer) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomViewerSchema.safeParse(viewer);

    if (!room.success || !member.success) return invalidRoomRequest;

    return openEventStream(room.data, member.data);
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

export async function selectRoomGame(roomId: string, memberId: string, gameId: GameId) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomIdSchema.safeParse(memberId);
    const game = gameIdSchema.safeParse(gameId);

    if (!room.success || !member.success) return invalidRoomRequest;
    if (!game.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: ROOM_ERROR_CODES.gameInvalid } };
    }

    return setRoomGame(room.data, member.data, game.data);
}

export async function startRoomMatch(roomId: string, memberId: string) {
    const room = roomIdSchema.safeParse(roomId);
    const member = roomIdSchema.safeParse(memberId);

    if (!room.success || !member.success) return invalidRoomRequest;

    return startMatch(room.data, member.data);
}
