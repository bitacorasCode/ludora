import 'server-only';

import { randomUUID } from 'node:crypto';

import { cookies } from 'next/headers';

import { NODE_ENVIRONMENT } from '@/config/environment';

import { roomGuestCredentialSchema } from '../schema';

const isProduction = process.env.NODE_ENV === NODE_ENVIRONMENT.production;
const guestCookieName = isProduction ? '__Host-ludora_room_guest' : 'ludora_room_guest';

export async function getRoomGuestCredential(): Promise<string | undefined> {
    const store = await cookies();
    return roomGuestCredentialSchema.safeParse(store.get(guestCookieName)?.value).data;
}

export async function ensureRoomGuestCredential(): Promise<void> {
    if (await getRoomGuestCredential()) return;

    const store = await cookies();
    store.set(guestCookieName, randomUUID(), {
        httpOnly: true,
        path: '/',
        sameSite: 'lax',
        secure: isProduction,
    });
}
