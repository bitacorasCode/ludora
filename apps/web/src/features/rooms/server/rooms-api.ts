import 'server-only';

import { EVENT_STREAM_PATH } from '@ludora/contracts/events';
import { type GameId, getGuestMovePath } from '@ludora/contracts/games';
import type { z } from 'zod';

import { isAuthenticationError, OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES, authenticatedApi, HTTP_STATUS, publicApi } from '@/lib/api';
import { getApiBaseUrl } from '@/lib/api/config';
import { parseApiResponse } from '@/lib/api/parse-api-response';
import { getRefreshToken } from '@/lib/session';

import { activeRoomsSchema, eventTicketSchema, roomDetailsSchema, roomMatchSchema, roomMutationSchema, roomReferenceSchema, type RoomViewer } from '../schema';
import { getGuestRoomIds, getRoomGuestCredential } from './guest-cookie';

const ROOMS_ENDPOINT = '/rooms';
const ACTIVE_ROOMS_ENDPOINT = `${ROOMS_ENDPOINT}/active/memberships`;

type MatchActionPayload = { matchId: string } & Record<string, unknown>;

export async function createRoom() {
    const result = await authenticatedApi.post(ROOMS_ENDPOINT, undefined);

    return parseApiResponse(result, roomReferenceSchema);
}

export async function joinUserRoom(inviteCode: string) {
    const guestCredential = await getRoomGuestCredential();
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/join`, { inviteCode, guestCredential });

    return parseApiResponse(result, roomReferenceSchema);
}

export async function joinGuestRoom(inviteCode: string, guestCredential: string) {
    const result = await publicApi.post(`${ROOMS_ENDPOINT}/join/guest`, {
        inviteCode,
        guestCredential,
    });

    return parseApiResponse(result, roomReferenceSchema);
}

export async function getActiveRooms() {
    const [account, guests] = await Promise.all([
        authenticatedApi.get(ACTIVE_ROOMS_ENDPOINT).then((result) => parseApiResponse(result, activeRoomsSchema)),
        getGuestActiveRooms(),
    ]);

    const rooms = new Map(guests.map((room) => [room.id, room]));
    if (account.status === OPERATION_STATUS.success) {
        for (const room of account.data) rooms.set(room.id, room);
    }
    return [...rooms.values()];
}

async function getGuestActiveRooms() {
    const [guestCredential, roomIds] = await Promise.all([getRoomGuestCredential(), getGuestRoomIds()]);
    if (!guestCredential || !roomIds.length) return [];

    const result = parseApiResponse(
        await publicApi.post(`${ACTIVE_ROOMS_ENDPOINT}/guest`, { guestCredential, roomIds }),
        activeRoomsSchema,
    );
    return result.status === OPERATION_STATUS.success ? result.data : [];
}

export async function getRoom(roomId: string, { signal, matchId }: { signal?: AbortSignal; matchId?: string } = {}) {
    const path = `${ROOMS_ENDPOINT}/${roomId}`;
    const query = matchId ? `?${new URLSearchParams({ matchId })}` : '';
    const result = parseApiResponse(await authenticatedApi.get(`${path}${query}`, { signal }), roomDetailsSchema);

    if (result.status === OPERATION_STATUS.success) return result;
    if (result.error.statusCode !== HTTP_STATUS.notFound && !isAuthenticationError(result.error)) return result;

    const guestCredential = await getRoomGuestCredential();

    if (!guestCredential) return result;

    const guestResult = parseApiResponse(
        await publicApi.post(`${path}/guest-access${query}`, { guestCredential }, { signal }),
        roomDetailsSchema,
    );

    if (
        guestResult.status === OPERATION_STATUS.error
        && guestResult.error.statusCode === HTTP_STATUS.notFound
        && isAuthenticationError(result.error)
        && await getRefreshToken()
    ) {
        return result;
    }

    return guestResult;
}

/** Posts as the viewer's account, or to the `/guest` variant with the guest credential cookie. */
async function postAsViewer<T>(
    path: string,
    payload: Record<string, unknown>,
    { memberId, isGuest }: RoomViewer,
    schema: z.ZodType<T>,
    signal?: AbortSignal,
) {
    const data = { ...payload, memberId };

    if (!isGuest) return parseApiResponse(await authenticatedApi.post(path, data, { signal }), schema);

    const guestCredential = await getRoomGuestCredential();

    if (!guestCredential) {
        return { status: OPERATION_STATUS.error, error: { errorCode: API_ERROR_CODES.authenticationRequired } };
    }

    return parseApiResponse(await publicApi.post(getGuestMovePath(path), { ...data, guestCredential }, { signal }), schema);
}

export function leaveRoomMember(roomId: string, viewer: RoomViewer) {
    return postAsViewer(`${ROOMS_ENDPOINT}/${roomId}/leave`, {}, viewer, roomMutationSchema);
}

export function recordRoomPresence(roomId: string, viewer: RoomViewer, signal: AbortSignal) {
    return postAsViewer(`${ROOMS_ENDPOINT}/${roomId}/presence`, {}, viewer, roomMutationSchema, signal);
}

/** The browser connects to the stream directly, so the URL carries the ticket that stands in for the session. */
export async function openEventStream(roomId: string, viewer: RoomViewer) {
    const result = await postAsViewer(`${ROOMS_ENDPOINT}/${roomId}/events/ticket`, {}, viewer, eventTicketSchema);
    if (result.status !== OPERATION_STATUS.success) return result;

    const url = new URL(EVENT_STREAM_PATH, getApiBaseUrl());
    url.searchParams.set('ticket', result.data.ticket);

    return { status: OPERATION_STATUS.success, data: { url: url.toString() } } as const;
}

export async function assignRoomHost(roomId: string, memberId: string, targetMemberId: string) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/${roomId}/host`, { memberId, targetMemberId });

    return parseApiResponse(result, roomMutationSchema);
}

export async function kickRoomMember(roomId: string, memberId: string, targetMemberId: string) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/${roomId}/kick`, { memberId, targetMemberId });

    return parseApiResponse(result, roomMutationSchema);
}

export async function changeRoomInvite(roomId: string, memberId: string, inviteCode: string) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/${roomId}/invite/rotate`, { memberId, inviteCode });

    return parseApiResponse(result, roomMutationSchema);
}

export async function setRoomGame(roomId: string, memberId: string, gameId: GameId) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/${roomId}/game`, { memberId, gameId });

    return parseApiResponse(result, roomMutationSchema);
}

export async function startMatch(roomId: string, memberId: string) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/${roomId}/match/start`, { memberId });

    return parseApiResponse(result, roomMatchSchema);
}

export function postMatchAction<T>(
    { roomId, gameId, action }: { roomId: string; gameId: GameId; action: string },
    payload: MatchActionPayload,
    viewer: RoomViewer,
    schema: z.ZodType<T>,
) {
    return postAsViewer(`${ROOMS_ENDPOINT}/${roomId}/match/${gameId}/${action}`, payload, viewer, schema);
}
