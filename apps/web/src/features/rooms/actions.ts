'use server';

import type { GameId } from '@ludora/contracts/games';
import type { MatchPlayerColor, ReinforcementPlacement } from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';

import { initialPlacementSchema, openingColorSchema, openingRollSchema } from '@/features/games/defend-the-attack/schema';
import { gameIdSchema } from '@/features/games/schema';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { roomIdSchema, roomInviteCodeSchema, type RoomViewer, roomViewerSchema } from './schema';
import { ensureRoomGuestCredential, getRoomGuestCredential } from './server/guest-cookie';
import {
    assignRoomHost,
    changeRoomInvite,
    createRoom,
    joinGuestRoom,
    joinUserRoom,
    kickRoomMember,
    leaveRoomMember,
    reserveMatchColor,
    rollMatchOpening,
    saveInitialPlacement,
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
    // Commit the credential to the browser before trying to reserve a seat.
    await ensureRoomGuestCredential();
}

export async function joinRoomAsGuest(inviteCode: string) {
    const code = roomInviteCodeSchema.safeParse(inviteCode);

    if (!code.success) {
        return { status: OPERATION_STATUS.error, error: { errorCode: ROOM_ERROR_CODES.invitationInvalid } };
    }

    const credential = await getRoomGuestCredential();

    if (!credential) return invalidRoomRequest;

    return joinGuestRoom(code.data, credential);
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

export async function chooseMatchColor(roomId: string, matchId: string, color: MatchPlayerColor, viewer: RoomViewer) {
    const request = openingColorSchema.safeParse({ roomId, matchId, color });
    const member = roomViewerSchema.safeParse(viewer);

    if (!request.success || !member.success) return invalidRoomRequest;

    return reserveMatchColor(request.data.roomId, request.data.matchId, request.data.color, member.data);
}

export async function rollOpeningDie(roomId: string, matchId: string, round: number, viewer: RoomViewer) {
    const request = openingRollSchema.safeParse({ roomId, matchId, round });
    const member = roomViewerSchema.safeParse(viewer);

    if (!request.success || !member.success) return invalidRoomRequest;

    return rollMatchOpening(request.data.roomId, request.data.matchId, request.data.round, member.data);
}

export async function confirmInitialPlacement(roomId: string, matchId: string, placements: ReinforcementPlacement[], viewer: RoomViewer) {
    const request = initialPlacementSchema.safeParse({ roomId, matchId, placements });
    const member = roomViewerSchema.safeParse(viewer);

    if (!request.success || !member.success) return invalidRoomRequest;

    return saveInitialPlacement(request.data.roomId, request.data.matchId, request.data.placements, member.data);
}
