import { randomUUID } from 'node:crypto';

import { findGameDefinition, isGameCompatible } from '@ludora/contracts/games';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomRepository } from './repositories/room.repository.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';
import type { RoomMemberTargetDto, RotateRoomInviteDto, SelectRoomGameDto } from './room-requests.js';
import { assertLobbyOpen } from './room-state.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

@Injectable()
export class RoomModerationService {
    constructor(
        private readonly roomRepository: RoomRepository,
        private readonly prisma: PrismaService,
    ) { }

    transferHost(roomId: string, userId: string, { memberId, targetMemberId }: RoomMemberTargetDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);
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
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);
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
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);

            if (room.inviteCode === inviteCode) {
                await this.roomRepository.setInviteCode(room.id, randomUUID(), tx);
            }

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    selectGame(roomId: string, userId: string, { memberId, gameId }: SelectRoomGameDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);
            const game = await this.getCompatibleGame(room.id, gameId, tx);

            await this.roomRepository.setSelectedGame(room.id, game.id, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    startMatch(roomId: string, userId: string, memberId: string) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockRoomForHost(roomId, userId, memberId, tx);

            if (room.activeMatchId) return { matchId: room.activeMatchId };

            await this.getCompatibleGame(room.id, room.selectedGameId, tx);
            const matchId = randomUUID();

            await this.roomRepository.startMatch(room.id, matchId, new Date(), tx);

            return { matchId };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async getCompatibleGame(roomId: string, gameId: string | null, tx: Prisma.TransactionClient) {
        const game = gameId ? findGameDefinition(gameId) : undefined;

        if (!game) {
            throw new BadRequestException('Choose a game from the catalog.', {
                errorCode: ROOM_ERROR_CODES.gameInvalid,
            });
        }

        const { connectedSince } = getRoomPresenceCutoffs();
        const connectedPlayers = await this.roomRepository.countConnectedMembers(roomId, connectedSince, tx);

        if (!isGameCompatible(game, connectedPlayers)) {
            throw new ConflictException('This game does not support the current number of connected players.', {
                errorCode: ROOM_ERROR_CODES.gamePlayerCountInvalid,
            });
        }

        return game;
    }

    private async lockLobbyForHost(roomId: string, userId: string, memberId: string, tx: Prisma.TransactionClient) {
        const room = await this.lockRoomForHost(roomId, userId, memberId, tx);
        assertLobbyOpen(room.activeMatchId);

        return room;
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
