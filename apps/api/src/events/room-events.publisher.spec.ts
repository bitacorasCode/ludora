import { vi } from 'vitest';

import { MATCH_ID, ROOM_ID } from '../../test/fixtures/rooms.js';
import type { Prisma } from '../generated/prisma/client.js';
import { ROOM_EVENT_KIND, ROOM_EVENTS_CHANNEL } from './room-events.js';
import { RoomEventsPublisher } from './room-events.publisher.js';

describe('RoomEventsPublisher', () => {
    const executeRaw = vi.fn().mockResolvedValue(1);
    const tx = { $executeRaw: executeRaw } as unknown as Prisma.TransactionClient;
    const publisher = new RoomEventsPublisher();

    beforeEach(() => {
        executeRaw.mockClear();
    });

    it('sends only the room ID for a room change through the supplied transaction', async () => {
        await publisher.notifyRoomChanged(ROOM_ID, tx);

        expect(executeRaw).toHaveBeenCalledExactlyOnceWith(
            ['SELECT pg_notify(', ', ', ')'],
            ROOM_EVENTS_CHANNEL,
            JSON.stringify({ kind: ROOM_EVENT_KIND.roomChanged, roomId: ROOM_ID }),
        );
    });

    it('sends only the room, match, and revision for a match change', async () => {
        await publisher.notifyMatchChanged({ roomId: ROOM_ID, matchId: MATCH_ID, revision: 12 }, tx);

        expect(executeRaw).toHaveBeenCalledExactlyOnceWith(
            ['SELECT pg_notify(', ', ', ')'],
            ROOM_EVENTS_CHANNEL,
            JSON.stringify({ kind: ROOM_EVENT_KIND.matchChanged, roomId: ROOM_ID, matchId: MATCH_ID, revision: 12 }),
        );
    });
});
