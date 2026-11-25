import { Injectable } from '@nestjs/common';

import type { Prisma, Room } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';

export type RoomMemberIdentity = { userId: string } | { guestCredentialHash: string };

@Injectable()
export class RoomRepository {
    constructor(private readonly prisma: PrismaService) { }

    createWithHost({ hostId, inviteCode }: Pick<Room, 'hostId' | 'inviteCode'>) {
        return this.prisma.room.create({
            data: {
                hostId,
                inviteCode,
                members: { create: { userId: hostId } },
            },
            select: {
                id: true,
                capacity: true,
                inviteCode: true,
            },
        });
    }

    async lockByInviteCode(inviteCode: string, tx: Prisma.TransactionClient) {
        const [room] = await tx.$queryRaw<Pick<Room, 'id' | 'capacity'>[]>`
            SELECT id, capacity
            FROM rooms
            WHERE invite_code = ${inviteCode}
            FOR UPDATE
        `;

        return room;
    }

    findMembership(roomId: string, identity: RoomMemberIdentity, tx: Prisma.TransactionClient) {
        return tx.roomMember.findFirst({
            where: { roomId, ...identity },
            select: { id: true },
        });
    }

    countMembers(roomId: string, tx: Prisma.TransactionClient) {
        return tx.roomMember.count({ where: { roomId } });
    }

    addMember(
        roomId: string,
        member: { userId: string } | { guestName: string; guestCredentialHash: string },
        tx: Prisma.TransactionClient,
    ) {
        return tx.roomMember.create({
            data: { roomId, ...member },
            select: { id: true },
        });
    }

    findForMember(roomId: string, identity: RoomMemberIdentity) {
        return this.prisma.room.findUnique({
            where: {
                id: roomId,
                members: { some: identity },
            },
            select: {
                capacity: true,
                hostId: true,
                inviteCode: true,
                members: {
                    orderBy: [{ joinedAt: 'asc' }, { id: 'asc' }],
                    select: {
                        id: true,
                        userId: true,
                        guestName: true,
                        user: { select: { nickname: true } },
                    },
                },
            },
        });
    }
}
