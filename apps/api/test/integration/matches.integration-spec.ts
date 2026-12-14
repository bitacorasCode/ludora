import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { DEFEND_THE_ATTACK_ERROR_CODES, type DefendTheAttackColor } from '@ludora/contracts/games/defend-the-attack';
import { HttpStatus, type INestApplication } from '@nestjs/common';

import { DefendTheAttackService } from '../../src/games/defend-the-attack/defend-the-attack.service.js';
import type { DefendTheAttackMatchState } from '../../src/games/defend-the-attack/rules/match-state.js';
import { RoomMatchesService } from '../../src/games/room-matches.service.js';
import { PrismaService } from '../../src/prisma/prisma.service.js';
import { RoomModerationService } from '../../src/rooms/room-moderation.service.js';
import { RoomsService } from '../../src/rooms/rooms.service.js';
import { startIntegrationApp, stopIntegrationApp } from './app.js';
import { createVerifiedUser, resetDatabase } from './database.js';

type Player = { userId: string; memberId: string };

describe('Defend The Attack matches against PostgreSQL', () => {
    let app: INestApplication;
    let prisma: PrismaService;
    let defendTheAttack: DefendTheAttackService;
    let roomMatches: RoomMatchesService;

    beforeAll(async () => {
        app = await startIntegrationApp();
        prisma = app.get(PrismaService);
        defendTheAttack = app.get(DefendTheAttackService);
        roomMatches = app.get(RoomMatchesService);
    });

    beforeEach(() => resetDatabase(prisma));

    afterAll(() => stopIntegrationApp(app));

    async function startMatch() {
        const rooms = app.get(RoomsService);
        const users = await Promise.all([createVerifiedUser(prisma), createVerifiedUser(prisma), createVerifiedUser(prisma)]);
        const room = await rooms.create(users[0].id);
        for (const user of users.slice(1)) await rooms.joinAsUser(room.inviteCode, user.id);

        const members = await prisma.roomMember.findMany({ where: { roomId: room.id }, select: { id: true, userId: true } });
        const players: Player[] = users.map(({ id }) => ({ userId: id, memberId: members.find((member) => member.userId === id)!.id }));
        const [host] = players;
        await app.get(RoomModerationService).selectGame(room.id, host.userId, { memberId: host.memberId, gameId: DEFEND_THE_ATTACK_GAME_ID });
        const { matchId } = await roomMatches.startMatch(room.id, host.userId, host.memberId);

        return { roomId: room.id, matchId, players };
    }

    function chooseColor(roomId: string, matchId: string, { userId, memberId }: Player, color: DefendTheAttackColor) {
        return defendTheAttack.chooseColor(roomId, { userId }, { matchId, memberId, color });
    }

    it('gives a color to only one of two players choosing it at once', async () => {
        const { roomId, matchId, players: [first, second] } = await startMatch();

        const results = await Promise.allSettled([
            chooseColor(roomId, matchId, first, 'teal'),
            chooseColor(roomId, matchId, second, 'teal'),
        ]);

        expect(results.filter(({ status }) => status === 'fulfilled')).toHaveLength(1);
        expect(results.find(({ status }) => status === 'rejected')).toMatchObject({
            reason: { status: HttpStatus.CONFLICT, response: { errorCode: DEFEND_THE_ATTACK_ERROR_CODES.colorTaken } },
        });
    });

    it('shows each player only their own mission and hand', async () => {
        const { roomId, matchId, players } = await startMatch();
        const colors: DefendTheAttackColor[] = ['teal', 'raspberry', 'gold'];
        for (const [index, player] of players.entries()) await chooseColor(roomId, matchId, player, colors[index]);
        const stored = await prisma.roomMatch.findUniqueOrThrow({ where: { id: matchId } });
        const { missions } = stored.state as unknown as DefendTheAttackMatchState;

        for (const { userId, memberId } of players) {
            const { match } = await roomMatches.getForUser(roomId, userId, matchId);
            const view = match?.state as Record<string, unknown>;

            expect(view.mission).toEqual(missions[memberId]);
            expect(view).not.toHaveProperty('missions');
            expect(view.cards).toEqual({ stockCount: expect.any(Number), hand: [] });
        }
    });
});
