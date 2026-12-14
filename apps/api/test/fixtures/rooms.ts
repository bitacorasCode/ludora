import { vi } from 'vitest';

import type { Prisma, Room } from '../../src/generated/prisma/client.js';
import type { PrismaService } from '../../src/prisma/prisma.service.js';
import { user } from './auth-users.js';

export const ROOM_ID = '680f142a-6082-4620-af4a-679913a8d941';
export const MATCH_ID = '286f417b-e14a-4d96-ad57-0f80af9037e4';
export const HOST_MEMBER_ID = '26d38ea7-45f9-453b-bebb-45b39cc30be5';
export const GUEST_MEMBER_ID = '2409f77f-959f-4915-843c-46974c36b3d6';
export const OTHER_MEMBER_ID = '87964f01-7eb6-4f04-93d1-cdd98884d3f9';
export const HOST_USER_ID = user.id;
export const OTHER_USER_ID = '7634c6d6-b4a9-4c18-a61d-75f2918f9d40';
export const ROOM_TIME = new Date('2026-12-14T15:00:00Z');

export function createRoom(overrides: Partial<Room> = {}): Room {
    return {
        id: ROOM_ID,
        hostId: HOST_USER_ID,
        capacity: 6,
        inviteCode: 'room-invitation',
        selectedGameId: null,
        activeMatchId: null,
        createdAt: ROOM_TIME,
        lastActiveAt: ROOM_TIME,
        closedAt: null,
        closeReason: null,
        ...overrides,
    };
}

export function createRoomTransaction() {
    const tx = {} as Prisma.TransactionClient;
    const runTransaction = vi.fn(async <T>(operation: (client: Prisma.TransactionClient) => Promise<T>) => operation(tx));

    return { tx, runTransaction, prisma: { $transaction: runTransaction } as unknown as PrismaService };
}
