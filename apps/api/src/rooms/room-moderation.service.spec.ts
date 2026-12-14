import { DEFEND_THE_ATTACK_GAME_ID, findGameDefinition } from '@ludora/contracts/games';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { HttpStatus } from '@nestjs/common';
import { vi } from 'vitest';

import { PLAYERS } from '../../test/fixtures/defend-the-attack.js';
import {
    createRoom, createRoomTransaction, GUEST_MEMBER_ID, HOST_MEMBER_ID, HOST_USER_ID, MATCH_ID, OTHER_MEMBER_ID, OTHER_USER_ID,
    ROOM_ID, ROOM_TIME,
} from '../../test/fixtures/rooms.js';
import type { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { RoomRepository } from './repositories/room.repository.js';
import { type InitializeRoomMatch, RoomModerationService } from './room-moderation.service.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';

const game = findGameDefinition(DEFEND_THE_ATTACK_GAME_ID)!;
const selectGame = { memberId: HOST_MEMBER_ID, gameId: DEFEND_THE_ATTACK_GAME_ID };
function setup() {
    const room = createRoom({ selectedGameId: DEFEND_THE_ATTACK_GAME_ID });
    const { prisma, tx } = createRoomTransaction();
    const repository = {
        lockById: vi.fn().mockResolvedValue(room),
        findMembership: vi.fn().mockResolvedValue({ id: HOST_MEMBER_ID }),
        findMemberById: vi.fn(),
        assignHost: vi.fn(),
        banMember: vi.fn(),
        removeMember: vi.fn(),
        countConnectedMembers: vi.fn().mockResolvedValue(game.minPlayers),
        setSelectedGame: vi.fn(),
        findMatchPlayers: vi.fn(),
        startMatch: vi.fn(),
    };
    const roomEvents = { notifyRoomChanged: vi.fn() };
    const service = new RoomModerationService(repository as unknown as RoomRepository, prisma, roomEvents as unknown as RoomEventsPublisher);
    const initializeMatch = vi.fn<InitializeRoomMatch>().mockResolvedValue(undefined);

    return { service, repository, roomEvents, room, tx, initializeMatch };
}

describe('RoomModerationService', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(ROOM_TIME);
    });

    afterEach(() => vi.useRealTimers());

    it('allows the current host to transfer ownership to another connected account', async () => {
        const { service, repository, roomEvents, tx } = setup();
        repository.findMemberById.mockResolvedValueOnce({ userId: OTHER_USER_ID, lastSeenAt: ROOM_TIME });

        await expect(service.transferHost(ROOM_ID, HOST_USER_ID, {
            memberId: HOST_MEMBER_ID, targetMemberId: OTHER_MEMBER_ID,
        })).resolves.toEqual({ accepted: true });
        expect(repository.lockById).toHaveBeenCalledBefore(repository.assignHost);
        expect(repository.assignHost).toHaveBeenCalledExactlyOnceWith(ROOM_ID, OTHER_USER_ID, tx);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it.each([
        ['a guest', { userId: null, lastSeenAt: ROOM_TIME }],
        ['a disconnected account', { userId: OTHER_USER_ID, lastSeenAt: getRoomPresenceCutoffs(ROOM_TIME.getTime()).connectedSince }],
    ])('refuses to transfer ownership to %s', async (_label, target) => {
        const { service, repository } = setup();
        repository.findMemberById.mockResolvedValueOnce(target);

        await expect(service.transferHost(ROOM_ID, HOST_USER_ID, {
            memberId: HOST_MEMBER_ID, targetMemberId: target.userId ? OTHER_MEMBER_ID : GUEST_MEMBER_ID,
        })).rejects.toMatchObject({
            status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.hostTargetInvalid },
        });
        expect(repository.assignHost).not.toHaveBeenCalled();
    });

    it('stores the ban before removing the guest membership', async () => {
        const { service, repository, roomEvents, tx } = setup();
        const guest = { userId: null, guestCredentialHash: 'banned-guest-hash', lastSeenAt: ROOM_TIME };
        repository.findMemberById.mockResolvedValueOnce(guest);

        await expect(service.kick(ROOM_ID, HOST_USER_ID, {
            memberId: HOST_MEMBER_ID, targetMemberId: GUEST_MEMBER_ID,
        })).resolves.toEqual({ accepted: true });
        expect(repository.banMember).toHaveBeenCalledExactlyOnceWith(ROOM_ID, guest, tx);
        expect(repository.banMember).toHaveBeenCalledBefore(repository.removeMember);
        expect(repository.removeMember).toHaveBeenCalledExactlyOnceWith(GUEST_MEMBER_ID, tx);
        expect(repository.removeMember).toHaveBeenCalledBefore(roomEvents.notifyRoomChanged);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('sets the selected game for a compatible number of connected players', async () => {
        const { service, repository, roomEvents, tx } = setup();

        await expect(service.selectGame(ROOM_ID, HOST_USER_ID, selectGame)).resolves.toEqual({ accepted: true });
        expect(repository.countConnectedMembers).toHaveBeenCalledExactlyOnceWith(ROOM_ID, getRoomPresenceCutoffs().connectedSince, tx);
        expect(repository.setSelectedGame).toHaveBeenCalledExactlyOnceWith(ROOM_ID, game.id, tx);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('restricts game selection to the current host', async () => {
        const { service, repository } = setup();

        await expect(service.selectGame(ROOM_ID, OTHER_USER_ID, selectGame)).rejects.toMatchObject({
            status: HttpStatus.FORBIDDEN, response: { errorCode: ROOM_ERROR_CODES.hostRequired },
        });
        expect(repository.setSelectedGame).not.toHaveBeenCalled();
    });

    it('rejects selecting the game when there are too few connected players', async () => {
        const { service, repository } = setup();
        repository.countConnectedMembers.mockResolvedValueOnce(game.minPlayers - 1);

        await expect(service.selectGame(ROOM_ID, HOST_USER_ID, selectGame)).rejects.toMatchObject({
            status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.gamePlayerCountInvalid },
        });
        expect(repository.setSelectedGame).not.toHaveBeenCalled();
    });

    it.each([game.minPlayers - 1, game.maxPlayers + 1])('rejects starting the selected game with %i players', async (count) => {
        const { service, repository, initializeMatch } = setup();
        const players = Array.from({ length: count }, (_, index) => ({ memberId: String(index), name: null, guestNumber: index + 1 }));
        repository.findMatchPlayers.mockResolvedValueOnce(players);

        await expect(service.startMatch(ROOM_ID, HOST_USER_ID, HOST_MEMBER_ID, initializeMatch)).rejects.toMatchObject({
            status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.gamePlayerCountInvalid },
        });
        expect(initializeMatch).not.toHaveBeenCalled();
        expect(repository.startMatch).not.toHaveBeenCalled();
    });

    it('creates the match from the players read under the lock and activates it after initialization', async () => {
        const { service, repository, roomEvents, initializeMatch, tx } = setup();
        const players = PLAYERS.map(({ memberId, name, guestNumber }) => ({ memberId, name, guestNumber }));
        repository.findMatchPlayers.mockResolvedValueOnce(players);

        const { matchId } = await service.startMatch(ROOM_ID, HOST_USER_ID, HOST_MEMBER_ID, initializeMatch);

        expect(repository.lockById).toHaveBeenCalledBefore(repository.findMatchPlayers);
        expect(repository.findMatchPlayers).toHaveBeenCalledExactlyOnceWith(ROOM_ID, HOST_MEMBER_ID, getRoomPresenceCutoffs().connectedSince, tx);
        expect(initializeMatch).toHaveBeenCalledExactlyOnceWith({ roomId: ROOM_ID, matchId, gameId: game.id, players }, tx);
        expect(initializeMatch).toHaveBeenCalledBefore(repository.startMatch);
        expect(repository.startMatch).toHaveBeenCalledExactlyOnceWith(ROOM_ID, matchId, ROOM_TIME, tx);
        expect(repository.startMatch).toHaveBeenCalledBefore(roomEvents.notifyRoomChanged);
        expect(roomEvents.notifyRoomChanged).toHaveBeenCalledExactlyOnceWith(ROOM_ID, tx);
    });

    it('returns the active match on a repeated start without creating a second one', async () => {
        const { service, repository, roomEvents, initializeMatch, room } = setup();
        repository.lockById.mockResolvedValueOnce({ ...room, activeMatchId: MATCH_ID });

        await expect(service.startMatch(ROOM_ID, HOST_USER_ID, HOST_MEMBER_ID, initializeMatch)).resolves.toEqual({ matchId: MATCH_ID });
        expect(repository.findMatchPlayers).not.toHaveBeenCalled();
        expect(initializeMatch).not.toHaveBeenCalled();
        expect(roomEvents.notifyRoomChanged).not.toHaveBeenCalled();
    });
});
