'use server';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';

import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES } from '@/lib/api/constants';

import { roomGuestNameSchema, roomInviteCodeSchema } from './schema';
import { ensureRoomGuestCredential, getRoomGuestCredential } from './server/guest-cookie';
import { createRoom, joinGuestRoom, joinUserRoom } from './server/rooms-api';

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
