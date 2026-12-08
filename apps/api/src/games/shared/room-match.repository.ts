import type { GameId } from '@ludora/contracts/games';
import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { MATCH_UPDATES_CHANNEL, type MatchUpdate } from './match-events.js';

@Injectable()
export class RoomMatchRepository {
    constructor(private readonly prisma: PrismaService) {}

    create<TState extends object>(gameId: GameId, roomId: string, id: string, state: TState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.create({ data: { id, roomId, gameId, state: state as Prisma.InputJsonObject }, select: { id: true } });
    }

    async findState<TState>(gameId: GameId, roomId: string, id: string, tx: Prisma.TransactionClient = this.prisma) {
        const match = await tx.roomMatch.findUnique({ where: { id, roomId, gameId }, select: { state: true } });

        return match ? match.state as TState : null;
    }

    updateState<TState extends object>(roomId: string, id: string, state: TState, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({ where: { id, roomId }, data: { state: state as Prisma.InputJsonObject }, select: { id: true } });
    }

    /** PostgreSQL delivers the notification only if the transaction commits. */
    notifyUpdate(update: MatchUpdate, tx: Prisma.TransactionClient) {
        return tx.$executeRaw`SELECT pg_notify(${MATCH_UPDATES_CHANNEL}, ${JSON.stringify(update)})`;
    }
}
