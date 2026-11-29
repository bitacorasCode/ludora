import type { MatchOpening } from '@ludora/contracts/games/defend-the-attack';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class RoomMatchRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, opening: MatchOpening, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, opening }, select: { id: true } });
    }

    async findOpening(roomId: string, id: string, tx: Prisma.TransactionClient = this.prisma) {
        const match = await tx.roomMatch.findUnique({ where: { id, roomId }, select: { opening: true } });

        return match ? match.opening as MatchOpening : null;
    }

    updateOpening(roomId: string, id: string, opening: MatchOpening, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { opening }, select: { id: true } });
    }
}
