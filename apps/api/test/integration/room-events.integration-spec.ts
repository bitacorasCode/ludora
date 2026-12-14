import { randomUUID } from 'node:crypto';

import { type INestApplication, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { filter, firstValueFrom, timeout } from 'rxjs';
import { vi } from 'vitest';

import { ROOM_EVENT_KIND } from '../../src/events/room-events.js';
import { RoomEventsListener } from '../../src/events/room-events.listener.js';
import { RoomEventsPublisher } from '../../src/events/room-events.publisher.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { startIntegrationApp, stopIntegrationApp } from './app.js';

const DELIVERY_TIMEOUT_MS = 5_000;
const SILENCE_MS = 1_000;
const RECONNECT_TIMEOUT_MS = 10_000;
const RETRY_INTERVAL_MS = 250;

describe('room events through PostgreSQL', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let publisher: RoomEventsPublisher;
    const listeners: RoomEventsListener[] = [];

    beforeAll(async () => {
        vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        app = await startIntegrationApp();
        prisma = app.get(PrismaService);
        publisher = app.get(RoomEventsPublisher);
    });

    afterEach(async () => {
        await Promise.all(listeners.splice(0).map((listener) => listener.onModuleDestroy()));
    });

    afterAll(async () => {
        await stopIntegrationApp(app);
        vi.restoreAllMocks();
    });

    /** Another API instance's listener, with its own connection to the database. */
    async function startListener() {
        const listener = new RoomEventsListener(new ConfigService({ DATABASE_URL: process.env.DATABASE_URL }));
        await listener.onApplicationBootstrap();
        listeners.push(listener);
        return listener;
    }

    function nextEventFor(listener: RoomEventsListener, roomId: string, waitMs = DELIVERY_TIMEOUT_MS) {
        return firstValueFrom(listener.events$.pipe(filter((event) => event.roomId === roomId), timeout(waitMs)));
    }

    function notifyCommitted(roomId: string) {
        return prisma.$transaction((tx) => publisher.notifyRoomChanged(roomId, tx));
    }

    it('delivers a committed change to every API instance', async () => {
        const [first, second] = await Promise.all([startListener(), startListener()]);
        const roomId = randomUUID();
        const deliveries = Promise.all([nextEventFor(first, roomId), nextEventFor(second, roomId)]);

        await notifyCommitted(roomId);

        await expect(deliveries).resolves.toEqual([
            { kind: ROOM_EVENT_KIND.roomChanged, roomId },
            { kind: ROOM_EVENT_KIND.roomChanged, roomId },
        ]);
    });

    it('delivers nothing when the change rolls back', async () => {
        const listener = await startListener();
        const roomId = randomUUID();
        const delivery = nextEventFor(listener, roomId, SILENCE_MS);

        await expect(prisma.$transaction(async (tx) => {
            await publisher.notifyRoomChanged(roomId, tx);
            throw new Error('move rejected');
        })).rejects.toThrow('move rejected');

        await expect(delivery).rejects.toThrow();
    });

    it('listens again after PostgreSQL drops its connection', async () => {
        const listener = await startListener();
        const roomId = randomUUID();
        const delivery = nextEventFor(listener, roomId, RECONNECT_TIMEOUT_MS);

        await prisma.$executeRaw`
            SELECT pg_terminate_backend(pid) FROM pg_stat_activity
            WHERE datname = current_database() AND pid <> pg_backend_pid() AND query LIKE 'LISTEN%'`;

        // Notices sent while the listener reconnects are lost, so keep notifying until one arrives.
        const retries = setInterval(() => { void notifyCommitted(roomId); }, RETRY_INTERVAL_MS);
        try {
            await expect(delivery).resolves.toEqual({ kind: ROOM_EVENT_KIND.roomChanged, roomId });
        } finally {
            clearInterval(retries);
        }
    });
});
