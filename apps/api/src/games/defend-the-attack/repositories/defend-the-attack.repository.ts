import type { MatchMission } from '@ludora/contracts/games/defend-the-attack';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { DefendTheAttackMatchState } from '../rules/match-cards.js';
import type { AssignedMission } from '../rules/match-missions.js';

@Injectable()
export class DefendTheAttackRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, opening: DefendTheAttackMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, state: opening }, select: { id: true } });
    }

    async findOpening(roomId: string, id: string, tx: Prisma.TransactionClient) {
        const match = await tx.roomMatch.findUnique({ where: { id, roomId }, select: { state: true } });

        return match ? match.state as DefendTheAttackMatchState : null;
    }

    async findForViewer(roomId: string, id: string, memberId: string) {
        const match = await this.prisma.roomMatch.findUnique({
            where: { id, roomId },
            select: {
                state: true,
                missions: { where: { memberId }, select: { objective: true } },
            },
        });

        if (!match) return null;

        return {
            opening: match.state as DefendTheAttackMatchState,
            mission: (match.missions[0]?.objective as MatchMission | undefined) ?? null,
        };
    }

    createMissions(
        matchId: string,
        missions: AssignedMission[],
        tx: Prisma.TransactionClient,
    ) {
        return tx.roomMatchMission.createMany({
            data: missions.map((mission) => ({ matchId, ...mission })),
        });
    }

    async findMissions(matchId: string, tx: Prisma.TransactionClient): Promise<AssignedMission[]> {
        const missions = await tx.roomMatchMission.findMany({ where: { matchId }, select: { memberId: true, objective: true } });
        return missions.map(({ memberId, objective }) => ({ memberId, objective: objective as MatchMission }));
    }

    updateOpening(roomId: string, id: string, opening: DefendTheAttackMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { state: opening }, select: { id: true } });
    }
}
