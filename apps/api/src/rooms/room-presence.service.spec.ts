import { HttpStatus } from '@nestjs/common';
import { vi } from 'vitest';

import {
    createRoom, createRoomTransaction, HOST_MEMBER_ID, HOST_USER_ID, MATCH_ID, OTHER_MEMBER_ID, OTHER_USER_ID, ROOM_ID, ROOM_TIME,
} from '../../test/fixtures/rooms.js';
import type { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { RoomRepository } from './repositories/room.repository.js';
import type { RoomPresenceRepository } from './repositories/room-presence.repository.js';
import { getRoomPresenceCutoffs, ROOM_CLEANUP_INTERVAL_MS } from './room-presence.config.js';
import { RoomPresenceService } from './room-presence.service.js';

const identity = { userId: HOST_USER_ID };

function setup() {
    const room = createRoom();
    const { prisma, tx } = createRoomTransaction();
    const rooms = {
        lockById: vi.fn().mockResolvedValue(room),
        findMembership: vi.fn().mockResolvedValue({ id: HOST_MEMBER_ID, lastSeenAt: ROOM_TIME }),
        touchRoom: vi.fn(),
        findNextHost: vi.fn(),
        assignHost: vi.fn(),
    };
    const presence = {
        touchMember: vi.fn(),
        hasConnectedMember: vi.fn(),
        findInactiveMembers: vi.fn().mockResolvedValue([]),
        removeMembers: vi.fn(),
        closeIdleRooms: vi.fn(),
        deleteClosedRooms: vi.fn(),
    };
    const roomEvents = { notifyRoomChanged: vi.fn() };
    const service = new RoomPresenceService(
        rooms as unknown as RoomRepository, presence as unknown as RoomPresenceRepository, prisma, roomEvents as unknown as RoomEventsPublisher,
    );

    return { service, room, rooms, presence, roomEvents, tx };
}

describe('RoomPresenceService', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(ROOM_TIME);
        vi.stubEnv('ROOM_IDLE_EXPIRATION_ENABLED', 'true');
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
    });

    it('refreshes both timestamps and retains inactive seats during an active match', async () => {
        const { service, rooms, room, presence, roomEvents, tx } = setup();
        rooms.lockById.mockResolvedValueOnce({ ...room, activeMatchId: MATCH_ID });

        await expect(service.record(ROOM_ID, HOST_MEMBER_ID, identity)).resolves.toEqual({ accepted: true });
        expect(rooms.lockById).toHaveBeenCalledBefore(presence.touchMember);
        expect(presence.touchMember).toHaveBeenCalledExactlyOnceWith(HOST_MEMBER_ID, ROOM_TIME, tx);
        expect(rooms.touchRoom).toHaveBeenCalledExactlyOnceWith(ROOM_ID, ROOM_TIME, tx);
        expect(presence.findInactiveMembers).not.toHaveBeenCalled();
        expect(roomEvents.notifyRoomChanged).not.toHaveBeenCalled();
    });

    it('finds the member by the ID an event ticket carries', async () => {
        const { service, rooms, presence, tx } = setup();

        await expect(service.record(ROOM_ID, HOST_MEMBER_ID, { id: HOST_MEMBER_ID })).resolves.toEqual({ accepted: true });
        expect(rooms.findMembership).toHaveBeenCalledExactlyOnceWith(ROOM_ID, { id: HOST_MEMBER_ID }, tx);
        expect(presence.touchMember).toHaveBeenCalledExactlyOnceWith(HOST_MEMBER_ID, ROOM_TIME, tx);
    });

    it('tells the room when a disconnected member comes back', async () => {
        const { service, rooms, presence, roomEvents, tx } = setup();
        rooms.findMembership.mockResolvedValueOnce({ id: HOST_MEMBER_ID, lastSeenAt: getRoomPresenceCutoffs().connectedSince });

        await expect(service.record(ROOM_ID, HOST_MEMBER_ID, identity)).resolves.toEqual({ accepted: true });
        expect(presence.touchMember).toHaveBeenCalledBefore(roomEvents.notifyRoomChanged);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('rejects a heartbeat at the room expiry boundary without reviving the room', async () => {
        const { service, room, rooms, presence } = setup();
        rooms.lockById.mockResolvedValueOnce({ ...room, lastActiveAt: getRoomPresenceCutoffs().idleSince });

        await expect(service.record(ROOM_ID, HOST_MEMBER_ID, identity)).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
        expect(rooms.findMembership).not.toHaveBeenCalled();
        expect(presence.touchMember).not.toHaveBeenCalled();
        expect(rooms.touchRoom).not.toHaveBeenCalled();
    });

    it('assigns a successor before releasing an inactive host in the lobby', async () => {
        const { service, rooms, presence, roomEvents, tx } = setup();
        rooms.findMembership.mockResolvedValueOnce({ id: OTHER_MEMBER_ID, lastSeenAt: ROOM_TIME });
        rooms.findNextHost.mockResolvedValueOnce({ userId: OTHER_USER_ID });
        presence.findInactiveMembers.mockResolvedValueOnce([{ id: HOST_MEMBER_ID, userId: HOST_USER_ID }]);

        await expect(service.record(ROOM_ID, OTHER_MEMBER_ID, { userId: OTHER_USER_ID })).resolves.toEqual({ accepted: true });
        const { inactiveSince, connectedSince } = getRoomPresenceCutoffs();
        expect(presence.findInactiveMembers).toHaveBeenCalledExactlyOnceWith(ROOM_ID, inactiveSince, tx);
        expect(rooms.findNextHost).toHaveBeenCalledExactlyOnceWith(ROOM_ID, HOST_MEMBER_ID, connectedSince, tx);
        expect(rooms.assignHost).toHaveBeenCalledExactlyOnceWith(ROOM_ID, OTHER_USER_ID, tx);
        expect(rooms.assignHost).toHaveBeenCalledBefore(presence.removeMembers);
        expect(presence.removeMembers).toHaveBeenCalledExactlyOnceWith(ROOM_ID, [HOST_MEMBER_ID], tx);
        expect(presence.removeMembers).toHaveBeenCalledBefore(roomEvents.notifyRoomChanged);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('closes idle rooms and purges old closed rooms until the cleanup worker stops', async () => {
        const { service, presence } = setup();
        service.onApplicationBootstrap();
        try {
            await vi.advanceTimersByTimeAsync(ROOM_CLEANUP_INTERVAL_MS);
            const { idleSince, closedBefore } = getRoomPresenceCutoffs();
            expect(presence.closeIdleRooms).toHaveBeenCalledExactlyOnceWith(idleSince, new Date());
            expect(presence.deleteClosedRooms).toHaveBeenCalledExactlyOnceWith(closedBefore);
        } finally {
            await service.onModuleDestroy();
        }
        await vi.advanceTimersByTimeAsync(ROOM_CLEANUP_INTERVAL_MS);
        expect(presence.closeIdleRooms).toHaveBeenCalledOnce();
    });
});
