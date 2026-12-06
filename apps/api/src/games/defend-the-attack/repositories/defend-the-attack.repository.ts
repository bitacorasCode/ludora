import { DEFEND_THE_ATTACK_GAME_ID } from '@ludora/contracts/games';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../../generated/prisma/client.js';
import { PrismaService } from '../../../prisma/prisma.service.js';
import type { DefendTheAttackMatchState } from '../rules/match-state.js';

@Injectable()
export class DefendTheAttackRepository {
    constructor(private readonly prisma: PrismaService) {}

    create(roomId: string, id: string, state: DefendTheAttackMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, gameId: DEFEND_THE_ATTACK_GAME_ID, state }, select: { id: true } });
    }

    async find(roomId: string, id: string, tx: Prisma.TransactionClient = this.prisma) {
        const match = await tx.roomMatch.findUnique({
            where: { id, roomId, gameId: DEFEND_THE_ATTACK_GAME_ID },
            select: { state: true },
        });

        return match ? match.state as DefendTheAttackMatchState : null;
    }

    update(roomId: string, id: string, state: DefendTheAttackMatchState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { state }, select: { id: true } });
    }
}
