import type { MatchMission, MatchOpening } from '@ludora/contracts/games/defend-the-attack';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';

@Injectable()
export class DefendTheAttackRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, opening: MatchOpening, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, opening }, select: { id: true } });
    }

    async findOpening(roomId: string, id: string, tx: Prisma.TransactionClient) {
        const match = await tx.roomMatch.findUnique({ where: { id, roomId }, select: { opening: true } });

        return match ? match.opening as MatchOpening : null;
    }

    async findForViewer(roomId: string, id: string, memberId: string) {
        const match = await this.prisma.roomMatch.findUnique({
            where: { id, roomId },
            select: {
                opening: true,
                missions: { where: { memberId }, select: { objective: true } },
            },
        });

        if (!match) return null;

        return {
            opening: match.opening as MatchOpening,
            mission: (match.missions[0]?.objective as MatchMission | undefined) ?? null,
        };
    }

    createMissions(
        matchId: string,
        missions: { memberId: string; objective: MatchMission }[],
        tx: Prisma.TransactionClient,
    ) {
        return tx.roomMatchMission.createMany({
            data: missions.map((mission) => ({ matchId, ...mission })),
        });
    }

    updateOpening(roomId: string, id: string, opening: MatchOpening, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { opening }, select: { id: true } });
    }
}
