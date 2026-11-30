import 'server-only';

import { randomUUID } from 'node:crypto';

import { ROOM_RESUME_LIMIT } from '@ludora/contracts/rooms';
import { cookies } from 'next/headers';

import { NODE_ENVIRONMENT } from '@/config/environment';

import { roomGuestCredentialSchema, roomIdSchema } from '../schema';

const isProduction = process.env.NODE_ENV === NODE_ENVIRONMENT.production;
const guestCookieName = isProduction ? '__Host-ludora_room_guest' : 'ludora_room_guest';
const guestRoomsCookieName = isProduction ? '__Host-ludora_guest_rooms' : 'ludora_guest_rooms';
const GUEST_COOKIE_OPTIONS = { httpOnly: true, path: '/', sameSite: 'lax', secure: isProduction } as const;

export async function getRoomGuestCredential(): Promise<string | undefined> {
    const store = await cookies();
    return roomGuestCredentialSchema.safeParse(store.get(guestCookieName)?.value).data;
}

export async function ensureRoomGuestCredential(): Promise<void> {
    if (await getRoomGuestCredential()) return;

    const store = await cookies();
    store.set(guestCookieName, randomUUID(), GUEST_COOKIE_OPTIONS);
}

export async function getGuestRoomIds() {
    const store = await cookies();
    const roomIds = store.get(guestRoomsCookieName)?.value.split(',') ?? [];
    return roomIds.slice(0, ROOM_RESUME_LIMIT).filter((roomId) => roomIdSchema.safeParse(roomId).success);
}

export async function rememberGuestRoom(roomId: string) {
    const store = await cookies();
    const roomIds = await getGuestRoomIds();
    const recentRooms = [roomId, ...roomIds.filter((id) => id !== roomId)].slice(0, ROOM_RESUME_LIMIT);

    store.set(guestRoomsCookieName, recentRooms.join(','), GUEST_COOKIE_OPTIONS);
}
