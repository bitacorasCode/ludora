import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { MilMatchState } from '../rules/mil-state.js';

@Injectable()
export class MilRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, state: MilMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, state }, select: { id: true } });
    }

    async find(roomId: string, id: string, tx: Prisma.TransactionClient = this.prisma) {
        const match = await tx.roomMatch.findUnique({ where: { id, roomId }, select: { state: true } });

        return match ? match.state as MilMatchState : null;
    }

    update(roomId: string, id: string, state: MilMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { state }, select: { id: true } });
    }
}
