import { EventEmitter } from 'node:events';

import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Client } from 'pg';
import { vi } from 'vitest';

import { MATCH_ID, ROOM_ID } from '../../test/fixtures/rooms.js';
import { MILLISECONDS_PER_SECOND } from '../common/constants/time.js';
import { ROOM_EVENT_KIND, ROOM_EVENTS_CHANNEL, type RoomEvent } from './room-events.js';
import { RoomEventsListener } from './room-events.listener.js';

vi.mock('pg', () => ({ Client: vi.fn() }));

const DATABASE_URL = 'postgresql://localhost:5432/test_listener';
const INITIAL_RECONNECT_DELAY_MS = MILLISECONDS_PER_SECOND;

class MockPgClient extends EventEmitter {
    connect = vi.fn().mockResolvedValue(undefined);
    query = vi.fn().mockResolvedValue(undefined);
    end = vi.fn().mockResolvedValue(undefined);
}

describe('RoomEventsListener', () => {
    const clients: MockPgClient[] = [];
    let listener: RoomEventsListener;

    beforeEach(() => {
        vi.useFakeTimers();
        clients.length = 0;
        vi.mocked(Client).mockReset().mockImplementation(function () {
            const client = new MockPgClient();
            clients.push(client);
            return client as unknown as Client;
        });
        vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        listener = new RoomEventsListener(new ConfigService({ DATABASE_URL }));
    });

    afterEach(async () => {
        await listener.onModuleDestroy();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('listens on the room channel and publishes only well-formed notifications', async () => {
        const receive = vi.fn<(event: RoomEvent) => void>();
        listener.events$.subscribe(receive);
        await listener.onApplicationBootstrap();
        const [client] = clients;
        const roomChanged = { kind: ROOM_EVENT_KIND.roomChanged, roomId: ROOM_ID };
        const matchChanged = { kind: ROOM_EVENT_KIND.matchChanged, roomId: ROOM_ID, matchId: MATCH_ID, revision: 12 };

        expect(Client).toHaveBeenCalledExactlyOnceWith({ connectionString: DATABASE_URL });
        expect(client.connect).toHaveBeenCalledBefore(client.query);
        expect(client.query).toHaveBeenCalledExactlyOnceWith(`LISTEN ${ROOM_EVENTS_CHANNEL}`);

        const malformed = [undefined, '{not-json', JSON.stringify({ ...matchChanged, revision: -1 }), JSON.stringify({ ...roomChanged, kind: 'other' })];
        for (const payload of [...malformed, JSON.stringify(roomChanged), JSON.stringify(matchChanged)]) {
            client.emit('notification', { channel: ROOM_EVENTS_CHANNEL, payload });
        }
        expect(receive.mock.calls).toEqual([[roomChanged], [matchChanged]]);
    });

    it('backs off after failed connections and resets the delay after reconnecting', async () => {
        vi.mocked(Client).mockImplementationOnce(function () {
            const client = new MockPgClient();
            client.connect.mockRejectedValueOnce(new Error('database offline'));
            clients.push(client);
            return client as unknown as Client;
        }).mockImplementationOnce(function () {
            const client = new MockPgClient();
            client.query.mockRejectedValueOnce(new Error('LISTEN failed'));
            clients.push(client);
            return client as unknown as Client;
        });
        await listener.onApplicationBootstrap();

        await vi.advanceTimersByTimeAsync(INITIAL_RECONNECT_DELAY_MS - 1);
        expect(clients).toHaveLength(1);
        await vi.advanceTimersByTimeAsync(1);
        expect(clients).toHaveLength(2);

        await vi.advanceTimersByTimeAsync(2 * INITIAL_RECONNECT_DELAY_MS - 1);
        expect(clients).toHaveLength(2);
        await vi.advanceTimersByTimeAsync(1);
        expect(clients).toHaveLength(3);
        expect(clients[2].query).toHaveBeenCalledExactlyOnceWith(`LISTEN ${ROOM_EVENTS_CHANNEL}`);

        clients[2].emit('error', new Error('connection lost'));
        clients[2].emit('end');
        expect(clients[2].end).toHaveBeenCalledOnce();
        await vi.advanceTimersByTimeAsync(INITIAL_RECONNECT_DELAY_MS);
        expect(clients).toHaveLength(4);
        expect(clients[3].query).toHaveBeenCalledExactlyOnceWith(`LISTEN ${ROOM_EVENTS_CHANNEL}`);
    });

    it('completes observers and cancels pending reconnections on shutdown', async () => {
        const complete = vi.fn();
        listener.events$.subscribe({ complete });
        await listener.onApplicationBootstrap();
        clients[0].emit('end');

        await listener.onModuleDestroy();
        await vi.advanceTimersByTimeAsync(INITIAL_RECONNECT_DELAY_MS);

        expect(complete).toHaveBeenCalledOnce();
        expect(clients).toHaveLength(1);
    });
});
