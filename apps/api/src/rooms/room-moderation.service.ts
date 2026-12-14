import { randomUUID } from 'node:crypto';

import { findGameDefinition, type GameId, isGameCompatible } from '@ludora/contracts/games';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { BadRequestException, ConflictException, ForbiddenException, Injectable } from '@nestjs/common';

import { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomRepository } from './repositories/room.repository.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';
import type { RoomMemberTargetDto, RotateRoomInviteDto, SelectRoomGameDto } from './room-requests.js';
import { assertLobbyOpen, getRoomClosure } from './room-state.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

export type RoomMatchSetup = {
    roomId: string;
    matchId: string;
    gameId: GameId;
    players: { memberId: string; name: string | null; guestNumber: number | null }[];
};

export type InitializeRoomMatch = (setup: RoomMatchSetup, tx: Prisma.TransactionClient) => Promise<void>;

@Injectable()
export class RoomModerationService {
    constructor(
        private readonly roomRepository: RoomRepository,
        private readonly prisma: PrismaService,
        private readonly roomEvents: RoomEventsPublisher,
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
            await this.roomEvents.notifyRoomChanged(room.id, tx);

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
            await this.roomEvents.notifyRoomChanged(room.id, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    rotateInvite(roomId: string, userId: string, { memberId, inviteCode }: RotateRoomInviteDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);

            if (room.inviteCode === inviteCode) {
                await this.roomRepository.setInviteCode(room.id, randomUUID(), tx);
                await this.roomEvents.notifyRoomChanged(room.id, tx);
            }

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    selectGame(roomId: string, userId: string, { memberId, gameId }: SelectRoomGameDto) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockLobbyForHost(roomId, userId, memberId, tx);
            const { connectedSince } = getRoomPresenceCutoffs();
            const count = await this.roomRepository.countConnectedMembers(room.id, connectedSince, tx);
            const game = this.getCompatibleGame(gameId, count);

            await this.roomRepository.setSelectedGame(room.id, game.id, tx);
            await this.roomEvents.notifyRoomChanged(room.id, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    startMatch(roomId: string, userId: string, memberId: string, initializeMatch: InitializeRoomMatch) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.lockRoomForHost(roomId, userId, memberId, tx);

            if (room.activeMatchId) return { matchId: room.activeMatchId };

            const now = new Date();
            const { connectedSince } = getRoomPresenceCutoffs(now.getTime());
            const players = await this.roomRepository.findMatchPlayers(room.id, memberId, connectedSince, tx);
            const game = this.getCompatibleGame(room.selectedGameId, players.length);
            const matchId = randomUUID();

            await initializeMatch({ roomId: room.id, matchId, gameId: game.id, players }, tx);
            await this.roomRepository.startMatch(room.id, matchId, now, tx);
            await this.roomEvents.notifyRoomChanged(room.id, tx);

            return { matchId };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private getCompatibleGame(gameId: string | null, connectedPlayers: number) {
        const game = gameId ? findGameDefinition(gameId) : undefined;

        if (!game) {
            throw new BadRequestException('Choose a game from the catalog.', {
                errorCode: ROOM_ERROR_CODES.gameInvalid,
            });
        }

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
        const host = room?.hostId === userId && !getRoomClosure(room, idleSince)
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
