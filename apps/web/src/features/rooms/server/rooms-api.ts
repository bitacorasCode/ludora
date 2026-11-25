import 'server-only';

import { isAuthenticationError, OPERATION_STATUS } from '@/lib/actions';
import { authenticatedApi, HTTP_STATUS, publicApi } from '@/lib/api';
import { parseApiResponse } from '@/lib/api/parse-api-response';

import { roomDetailsSchema, roomReferenceSchema } from '../schema';
import { getRoomGuestCredential } from './guest-cookie';

const ROOMS_ENDPOINT = '/rooms';

export async function createRoom() {
    const result = await authenticatedApi.post(ROOMS_ENDPOINT, undefined);

    return parseApiResponse(result, roomReferenceSchema);
}

export async function joinUserRoom(inviteCode: string) {
    const result = await authenticatedApi.post(`${ROOMS_ENDPOINT}/join`, { inviteCode });

    return parseApiResponse(result, roomReferenceSchema);
}

export async function joinGuestRoom(inviteCode: string, guestCredential: string, guestName: string) {
    const result = await publicApi.post(`${ROOMS_ENDPOINT}/join/guest`, {
        inviteCode,
        guestCredential,
        guestName,
    });

    return parseApiResponse(result, roomReferenceSchema);
}

export async function getRoom(roomId: string, signal?: AbortSignal) {
    const path = `${ROOMS_ENDPOINT}/${roomId}`;
    const result = parseApiResponse(await authenticatedApi.get(path, { signal }), roomDetailsSchema);

    if (result.status === OPERATION_STATUS.success) return result;
    if (result.error.statusCode !== HTTP_STATUS.notFound && !isAuthenticationError(result.error)) return result;

    const guestCredential = await getRoomGuestCredential();

    if (!guestCredential) return result;

    const guestResult = parseApiResponse(
        await publicApi.post(`${path}/guest-access`, { guestCredential }, { signal }),
        roomDetailsSchema,
    );

    return guestResult.status === OPERATION_STATUS.error
        && guestResult.error.statusCode === HTTP_STATUS.notFound
        ? result
        : guestResult;
}

export async function getRoomRoster(roomId: string, signal: AbortSignal) {
    const result = await getRoom(roomId, signal);

    if (result.status === OPERATION_STATUS.error) return result;

    const { capacity, members } = result.data;
    return { status: OPERATION_STATUS.success, data: { capacity, members } };
}
