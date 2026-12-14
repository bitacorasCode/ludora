import { randomUUID } from 'node:crypto';

import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { ROOM_CLOSE_REASON, ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { HttpStatus, type INestApplication } from '@nestjs/common';

import { RoomMatchesService } from '../../src/games/room-matches.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { RoomModerationService } from '../../src/rooms/room-moderation.service.js';
import { RoomsService } from '../../src/rooms/rooms.service.js';
import { startIntegrationApp, stopIntegrationApp } from './app.js';
import { createVerifiedUser, resetDatabase } from './database.js';

describe('rooms against PostgreSQL', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let rooms: RoomsService;
    let moderation: RoomModerationService;
    let roomMatches: RoomMatchesService;

    beforeAll(async () => {
        app = await startIntegrationApp();
        prisma = app.get(PrismaService);
        rooms = app.get(RoomsService);
        moderation = app.get(RoomModerationService);
        roomMatches = app.get(RoomMatchesService);
    });

    beforeEach(() => resetDatabase(prisma));

    afterAll(() => stopIntegrationApp(app));

    async function createRoom() {
        const host = await createVerifiedUser(prisma, 'Host');
        const room = await rooms.create(host.id);
        const hostMember = await prisma.roomMember.findFirstOrThrow({ where: { roomId: room.id, userId: host.id } });

        return { ...room, hostId: host.id, hostMemberId: hostMember.id };
    }

    async function addPlayers(inviteCode: string, count: number) {
        const players = [];
        for (let index = 0; index < count; index += 1) {
            const user = await createVerifiedUser(prisma);
            await rooms.joinAsUser(inviteCode, user.id);
            players.push(user);
        }
        return players;
    }

    async function prepareMatch() {
        const room = await createRoom();
        await addPlayers(room.inviteCode, 2);
        await moderation.selectGame(room.id, room.hostId, { memberId: room.hostMemberId, gameId: DEFEND_THE_ATTACK_GAME_ID });
        return room;
    }

    it('gives the last seat to exactly one of two players joining at once', async () => {
        const room = await createRoom();
        await addPlayers(room.inviteCode, room.capacity - 2);
        const [first, second] = await Promise.all([createVerifiedUser(prisma), createVerifiedUser(prisma)]);

        const results = await Promise.allSettled([
            rooms.joinAsUser(room.inviteCode, first.id),
            rooms.joinAsUser(room.inviteCode, second.id),
        ]);

        expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
        expect(results.find(({ status }) => status === 'rejected')).toMatchObject({
            reason: { status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.full } },
        });
        await expect(prisma.roomMember.count({ where: { roomId: room.id } })).resolves.toBe(room.capacity);
    });

    it('closes the room when the host leaves without a registered successor', async () => {
        const room = await createRoom();
        const guestCredential = randomUUID();
        await rooms.joinAsGuest({ inviteCode: room.inviteCode, guestCredential });

        await rooms.leaveAsUser(room.id, room.hostMemberId, room.hostId);

        await expect(prisma.room.findUniqueOrThrow({ where: { id: room.id } })).resolves.toMatchObject({
            closeReason: ROOM_CLOSE_REASON.hostUnavailable,
            closedAt: expect.any(Date),
        });
        await expect(rooms.getForGuest(room.id, guestCredential)).rejects.toMatchObject({ status: HttpStatus.GONE });
    });

    it('stops accepting the previous invitation once the host rotates it', async () => {
        const room = await createRoom();
        const player = await createVerifiedUser(prisma);

        await moderation.rotateInvite(room.id, room.hostId, { memberId: room.hostMemberId, inviteCode: room.inviteCode });
        const { inviteCode } = await prisma.room.findUniqueOrThrow({ where: { id: room.id } });

        await expect(rooms.joinAsUser(room.inviteCode, player.id)).rejects.toMatchObject({
            status: HttpStatus.NOT_FOUND, response: { errorCode: ROOM_ERROR_CODES.invitationInvalid },
        });
        await expect(rooms.joinAsUser(inviteCode, player.id)).resolves.toEqual({ id: room.id });
    });

    it('creates a single match when the host starts it twice at once', async () => {
        const room = await prepareMatch();

        const [first, second] = await Promise.all([
            roomMatches.startMatch(room.id, room.hostId, room.hostMemberId),
            roomMatches.startMatch(room.id, room.hostId, room.hostMemberId),
        ]);

        expect(second.matchId).toBe(first.matchId);
        await expect(prisma.roomMatch.count({ where: { roomId: room.id } })).resolves.toBe(1);
    });

    it('seats every member when a player joins while the match starts', async () => {
        const room = await prepareMatch();
        const latecomer = await createVerifiedUser(prisma);

        const [join, start] = await Promise.allSettled([
            rooms.joinAsUser(room.inviteCode, latecomer.id),
            roomMatches.startMatch(room.id, room.hostId, room.hostMemberId),
        ]);

        expect(start.status).toBe('fulfilled');
        if (join.status === 'rejected') {
            expect(join.reason).toMatchObject({ status: HttpStatus.CONFLICT, response: { errorCode: ROOM_ERROR_CODES.matchInProgress } });
        }
        const members = await prisma.roomMember.findMany({ where: { roomId: room.id }, select: { id: true } });
        const match = await prisma.roomMatch.findFirstOrThrow({ where: { roomId: room.id } });
        const players = (match.state as { players: { memberId: string }[] }).players;
        expect(players.map(({ memberId }) => memberId).toSorted()).toEqual(members.map(({ id }) => id).toSorted());
    });
});
