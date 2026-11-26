import { Injectable } from '@nestjs/common';

import type { Prisma } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

@Injectable()
export class RoomPresenceRepository {
    constructor(private readonly prisma: PrismaService) {}

    async hasConnectedMember(roomId: string, connectedSince: Date, tx: Prisma.TransactionClient) {
        const member = await tx.roomMember.findFirst({
            where: { roomId, lastSeenAt: { gt: connectedSince } },
            select: { id: true },
        });

        return Boolean(member);
    }

    findInactiveMembers(roomId: string, inactiveSince: Date, tx: Prisma.TransactionClient) {
        return tx.roomMember.findMany({
            where: { roomId, lastSeenAt: { lte: inactiveSince } },
            select: { id: true, userId: true },
        });
    }

    touchMember(memberId: string, lastSeenAt: Date, tx: Prisma.TransactionClient) {
        return tx.roomMember.update({
            where: { id: memberId },
            data: { lastSeenAt },
            select: { id: true },
        });
    }

    removeMembers(roomId: string, memberIds: string[], tx: Prisma.TransactionClient) {
        return tx.roomMember.deleteMany({ where: { roomId, id: { in: memberIds } } });
    }

    deleteIdleRooms(idleSince: Date) {
        return this.prisma.room.deleteMany({ where: { lastActiveAt: { lte: idleSince } } });
    }
}
