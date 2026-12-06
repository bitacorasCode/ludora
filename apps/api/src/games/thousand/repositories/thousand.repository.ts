import { THOUSAND_GAME_ID } from '@ludora/contracts/games';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { ThousandMatchState } from '../rules/thousand-state.js';

@Injectable()
export class ThousandRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, state: ThousandMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, gameId: THOUSAND_GAME_ID, state }, select: { id: true } });
    }

    async find(roomId: string, id: string, tx: Prisma.TransactionClient = this.prisma) {
        const match = await tx.roomMatch.findUnique({
            where: { id, roomId, gameId: THOUSAND_GAME_ID },
            select: { state: true },
        });

        return match ? match.state as ThousandMatchState : null;
    }

    update(roomId: string, id: string, state: ThousandMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { state }, select: { id: true } });
    }
}
