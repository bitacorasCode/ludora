import { ROOM_CLOSE_REASON, ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { HttpStatus } from '@nestjs/common';
import { vi } from 'vitest';

import {
    createRoom, createRoomTransaction, GUEST_MEMBER_ID, HOST_MEMBER_ID, HOST_USER_ID, MATCH_ID, OTHER_USER_ID, ROOM_ID, ROOM_TIME,
} from '../../test/fixtures/rooms.js';
import type { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { RoomRepository } from './repositories/room.repository.js';
import { getGuestIdentity } from './room-member-identity.js';
import type { RoomPresenceService } from './room-presence.service.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';
import { RoomsService } from './rooms.service.js';

const guestCredential = 'test-guest-credential';
const guestIdentity = getGuestIdentity(ROOM_ID, guestCredential);

function setup() {
    const room = createRoom();
    const { tx, runTransaction, prisma } = createRoomTransaction();
    const repository = {
        lockByInviteCode: vi.fn().mockResolvedValue(room),
        lockById: vi.fn().mockResolvedValue(room),
        isBanned: vi.fn().mockResolvedValue(false),
        findMembership: vi.fn().mockResolvedValue(null),
        findForMember: vi.fn().mockResolvedValue(null),
        findMemberAccess: vi.fn().mockResolvedValue(null),
        countMembers: vi.fn().mockResolvedValue(1),
        findGuestNumbers: vi.fn().mockResolvedValue([]),
        addMember: vi.fn(),
        touchRoom: vi.fn(),
        findNextHost: vi.fn(),
        closeRoom: vi.fn(),
        assignHost: vi.fn(),
        removeMember: vi.fn(),
    };
    const roomEvents = { notifyRoomChanged: vi.fn() };
    const service = new RoomsService(repository as unknown as RoomRepository, prisma, {} as RoomPresenceService, roomEvents as unknown as RoomEventsPublisher);

    return { service, repository, roomEvents, room, tx, runTransaction };
}

describe('RoomsService', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(ROOM_TIME);
        vi.stubEnv('ROOM_IDLE_EXPIRATION_ENABLED', 'true');
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
    });

    it('joins a registered player only after locking the room and checking capacity', async () => {
        const { service, repository, roomEvents, room, tx, runTransaction } = setup();

        await expect(service.joinAsUser(room.inviteCode, OTHER_USER_ID)).resolves.toEqual({ id: room.id });

        expect(runTransaction).toHaveBeenCalledExactlyOnceWith(expect.any(Function), ROOM_TRANSACTION_OPTIONS);
        expect(repository.lockByInviteCode).toHaveBeenCalledExactlyOnceWith(room.inviteCode, tx);
        expect(repository.lockByInviteCode).toHaveBeenCalledBefore(repository.countMembers);
        expect(repository.countMembers).toHaveBeenCalledExactlyOnceWith(room.id, tx);
        expect(repository.countMembers).toHaveBeenCalledBefore(repository.addMember);
        expect(repository.addMember).toHaveBeenCalledExactlyOnceWith(room.id, { userId: OTHER_USER_ID }, tx);
        expect(repository.touchRoom).toHaveBeenCalledExactlyOnceWith(room.id, ROOM_TIME, tx);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(room.id, tx);
    });

    it('returns an existing membership without taking a new seat when a match has started', async () => {
        const { service, repository, roomEvents, room, tx } = setup();
        repository.lockByInviteCode.mockResolvedValueOnce({ ...room, activeMatchId: MATCH_ID });
        repository.findMembership.mockResolvedValueOnce({ id: HOST_MEMBER_ID });

        await expect(service.joinAsUser(room.inviteCode, HOST_USER_ID)).resolves.toEqual({ id: room.id });

        expect(repository.findMembership).toHaveBeenCalledExactlyOnceWith(room.id, { userId: HOST_USER_ID }, tx);
        expect(repository.countMembers).not.toHaveBeenCalled();
        expect(repository.addMember).not.toHaveBeenCalled();
        expect(roomEvents.notifyRoomChanged).not.toHaveBeenCalled();
    });

    it('rejects a new member when the room is full', async () => {
        const { service, repository, room } = setup();
        repository.countMembers.mockResolvedValueOnce(room.capacity);

        await expect(service.joinAsUser(room.inviteCode, OTHER_USER_ID)).rejects.toMatchObject({
            status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.full },
        });
        expect(repository.addMember).not.toHaveBeenCalled();
        expect(repository.touchRoom).not.toHaveBeenCalled();
    });

    it('assigns the first unused guest number and stores the room-scoped credential hash', async () => {
        const { service, repository, room, tx } = setup();
        repository.findGuestNumbers.mockResolvedValueOnce([{ guestNumber: 1 }, { guestNumber: 3 }]);

        await expect(service.joinAsGuest({ inviteCode: room.inviteCode, guestCredential })).resolves.toEqual({ id: room.id });

        expect(repository.findMembership).toHaveBeenCalledExactlyOnceWith(room.id, guestIdentity, tx);
        expect(repository.addMember).toHaveBeenCalledExactlyOnceWith(room.id, { ...guestIdentity, guestNumber: 2 }, tx);
    });

    it('checks a guest ban before allowing a member to rejoin', async () => {
        const { service, repository, room, tx } = setup();
        repository.isBanned.mockResolvedValueOnce(true);

        await expect(service.joinAsGuest({ inviteCode: room.inviteCode, guestCredential })).rejects.toMatchObject({
            status: HttpStatus.FORBIDDEN, response: { errorCode: ROOM_ERROR_CODES.playerRemoved },
        });
        expect(repository.isBanned).toHaveBeenCalledExactlyOnceWith(room.id, guestIdentity, tx);
        expect(repository.findMembership).not.toHaveBeenCalled();
        expect(repository.addMember).not.toHaveBeenCalled();
    });

    it('does not reveal a private room to an authenticated non-member', async () => {
        const { service, repository } = setup();

        await expect(service.getForUser(ROOM_ID, OTHER_USER_ID)).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
        expect(repository.findForMember).toHaveBeenCalledExactlyOnceWith(ROOM_ID, { userId: OTHER_USER_ID });
    });

    it('returns the guest number without the host invitation or guest credential', async () => {
        const { service, repository, room } = setup();
        repository.findForMember.mockResolvedValueOnce({
            id: GUEST_MEMBER_ID,
            userId: null,
            room: {
                ...room,
                members: [{ id: GUEST_MEMBER_ID, guestNumber: 2, userId: null, user: null, lastSeenAt: ROOM_TIME, ...guestIdentity }],
            },
        });

        await expect(service.getForGuest(ROOM_ID, guestCredential)).resolves.toEqual({
            activeMatchId: null,
            capacity: room.capacity,
            inviteCode: null,
            selectedGameId: null,
            viewer: { memberId: GUEST_MEMBER_ID, isGuest: true },
            members: [{ id: GUEST_MEMBER_ID, name: null, guestNumber: 2, isHost: false, isRegistered: false, isConnected: true }],
        });
    });

    it('transfers the room to an eligible successor before removing the departing host', async () => {
        const { service, repository, roomEvents, tx } = setup();
        repository.findMembership.mockResolvedValueOnce({ id: HOST_MEMBER_ID });
        repository.findNextHost.mockResolvedValueOnce({ userId: OTHER_USER_ID });

        await expect(service.leaveAsUser(ROOM_ID, HOST_MEMBER_ID, HOST_USER_ID)).resolves.toEqual({ accepted: true });

        expect(repository.assignHost).toHaveBeenCalledExactlyOnceWith(ROOM_ID, OTHER_USER_ID, tx);
        expect(repository.assignHost).toHaveBeenCalledBefore(repository.removeMember);
        expect(repository.removeMember).toHaveBeenCalledExactlyOnceWith(HOST_MEMBER_ID, tx);
        expect(repository.removeMember).toHaveBeenCalledBefore(roomEvents.notifyRoomChanged);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('closes the room when the departing host has no successor and tells the room', async () => {
        const { service, repository, roomEvents, tx } = setup();
        repository.findMembership.mockResolvedValueOnce({ id: HOST_MEMBER_ID });
        repository.findNextHost.mockResolvedValueOnce(null);

        await expect(service.leaveAsUser(ROOM_ID, HOST_MEMBER_ID, HOST_USER_ID)).resolves.toEqual({ accepted: true });

        expect(repository.closeRoom).toHaveBeenCalledExactlyOnceWith(ROOM_ID, ROOM_CLOSE_REASON.hostUnavailable, tx);
        expect(repository.removeMember).not.toHaveBeenCalled();
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('rejects an event subscription when the identifier no longer matches the member', async () => {
        const { service, repository, room } = setup();
        repository.findMemberAccess.mockResolvedValueOnce({ id: HOST_MEMBER_ID, room });

        await expect(service.assertMember(ROOM_ID, GUEST_MEMBER_ID, guestIdentity)).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
        expect(repository.findMemberAccess).toHaveBeenCalledExactlyOnceWith(ROOM_ID, guestIdentity);
    });
});
