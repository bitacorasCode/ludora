import { randomUUID } from 'node:crypto';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomRepository } from './repositories/room.repository.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';
import type { RoomMemberTargetDto, RotateRoomInviteDto } from './room-requests.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

@Injectable()
export class RoomModerationService {
    constructor(
        private readonly roomRepository: RoomRepository,
        private readonly prisma: PrismaService,
    ) { }

    transferHost(roomId: string, userId: string, { memberId, targetMemberId }: RoomMemberTargetDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockRoomForHost(roomId, userId, memberId, tx);
            const target = await this.roomRepository.findMemberById(room.id, targetMemberId, tx);

            if (!target?.userId || target.userId === userId || target.lastSeenAt <= getRoomPresenceCutoffs().connectedSince) {
                throw new ConflictException('Choose another connected registered member of this room.', {
                    errorCode: ROOM_ERROR_CODES.hostTargetInvalid,
                });
            }

            await this.roomRepository.assignHost(room.id, target.userId, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    kick(roomId: string, userId: string, { memberId, targetMemberId }: RoomMemberTargetDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockRoomForHost(roomId, userId, memberId, tx);
            const target = await this.roomRepository.findMemberById(room.id, targetMemberId, tx);

            if (!target || memberId === targetMemberId) {
                throw new ConflictException('Choose another current member of this room.', {
                    errorCode: ROOM_ERROR_CODES.kickTargetInvalid,
                });
            }

            await this.roomRepository.banMember(room.id, target, tx);
            await this.roomRepository.removeMember(targetMemberId, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    rotateInvite(roomId: string, userId: string, { memberId, inviteCode }: RotateRoomInviteDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockRoomForHost(roomId, userId, memberId, tx);

            if (room.inviteCode === inviteCode) {
                await this.roomRepository.setInviteCode(room.id, randomUUID(), tx);
            }

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async lockRoomForHost(roomId: string, userId: string, memberId: string, tx: Prisma.TransactionClient) {
        const room = await this.roomRepository.lockById(roomId, tx);
        const { idleSince } = getRoomPresenceCutoffs();
        const host = room?.hostId === userId && room.lastActiveAt > idleSince
            ? await this.roomRepository.findMembership(room.id, { userId }, tx)
            : null;

        if (!room || host?.id !== memberId) {
            throw new ForbiddenException('Only the current host can manage this room.', {
                errorCode: ROOM_ERROR_CODES.hostRequired,
            });
        }

        return room;
    }
}
