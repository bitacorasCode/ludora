import { ROOM_RESUME_LIMIT, type RoomCloseReason } from '@ludora/contracts/rooms';
import { Injectable } from '@nestjs/common';

import type { Prisma, Room, RoomMember } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import type { RoomMemberIdentity, TicketMemberIdentity } from '../room-member-identity.js';

const MEMBERSHIP_ORDER = [
    { joinedAt: 'asc' },
    { id: 'asc' },
] satisfies Prisma.RoomMemberOrderByWithRelationInput[];

type RoomClosureFields = 'closedAt' | 'closeReason' | 'lastActiveAt';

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
        const [room] = await tx.$queryRaw<Pick<Room, 'id' | 'capacity' | 'activeMatchId' | RoomClosureFields>[]>`
            SELECT id, capacity, last_active_at AS "lastActiveAt", active_match_id AS "activeMatchId",
                closed_at AS "closedAt", close_reason AS "closeReason"
            FROM rooms
            WHERE invite_code = ${inviteCode}
            FOR UPDATE
        `;

        return room;
    }

    async lockById(roomId: string, tx: Prisma.TransactionClient) {
        const [room] = await tx.$queryRaw<Pick<Room, 'id' | 'hostId' | 'inviteCode' | 'selectedGameId' | 'activeMatchId' | RoomClosureFields>[]>`
            SELECT id, host_id AS "hostId", invite_code AS "inviteCode", last_active_at AS "lastActiveAt",
                selected_game_id AS "selectedGameId", active_match_id AS "activeMatchId",
                closed_at AS "closedAt", close_reason AS "closeReason"
            FROM rooms
            WHERE id = ${roomId}::uuid
            FOR UPDATE
        `;

        return room;
    }

    findMembership(roomId: string, identity: RoomMemberIdentity | TicketMemberIdentity, tx: Prisma.TransactionClient) {
        return tx.roomMember.findFirst({
            where: { roomId, ...identity },
            select: { id: true, lastSeenAt: true },
        });
    }

    findMemberAccess(roomId: string, member: RoomMemberIdentity) {
        return this.prisma.roomMember.findFirst({
            where: { roomId, ...member },
            select: { id: true, room: { select: { closedAt: true, closeReason: true, lastActiveAt: true } } },
        });
    }

    countMembers(roomId: string, tx: Prisma.TransactionClient) {
        return tx.roomMember.count({ where: { roomId } });
    }

    countConnectedMembers(roomId: string, connectedSince: Date, tx: Prisma.TransactionClient) {
        return tx.roomMember.count({ where: { roomId, lastSeenAt: { gt: connectedSince } } });
    }

    async findMatchPlayers(roomId: string, hostMemberId: string, connectedSince: Date, tx: Prisma.TransactionClient) {
        const members = await tx.roomMember.findMany({
            where: { roomId, OR: [{ id: hostMemberId }, { lastSeenAt: { gt: connectedSince } }] },
            orderBy: MEMBERSHIP_ORDER,
            select: { id: true, guestNumber: true, user: { select: { nickname: true } } },
        });

        return members.map(({ id, guestNumber, user }) => ({ memberId: id, guestNumber, name: user?.nickname ?? null }));
    }

    addMember(
        roomId: string,
        member: { userId: string } | { guestCredentialHash: string; guestNumber: number },
        tx: Prisma.TransactionClient,
    ) {
        return tx.roomMember.create({
            data: { roomId, ...member },
            select: { id: true },
        });
    }

    assignMemberAccount(memberId: string, userId: string, lastSeenAt: Date, tx: Prisma.TransactionClient) {
        return tx.roomMember.update({
            where: { id: memberId },
            data: { userId, guestCredentialHash: null, guestNumber: null, lastSeenAt },
            select: { id: true },
        });
    }

    findGuestNumbers(roomId: string, tx: Prisma.TransactionClient) {
        return tx.roomMember.findMany({
            where: { roomId, guestNumber: { not: null } },
            orderBy: { guestNumber: 'asc' },
            select: { guestNumber: true },
        });
    }

    removeMember(memberId: string, tx: Prisma.TransactionClient) {
        return tx.roomMember.delete({ where: { id: memberId }, select: { id: true } });
    }

    findMemberById(roomId: string, memberId: string, tx: Prisma.TransactionClient) {
        return tx.roomMember.findUnique({
            where: { id: memberId, roomId },
            select: { userId: true, guestCredentialHash: true, lastSeenAt: true },
        });
    }

    async isBanned(roomId: string, identity: RoomMemberIdentity, tx: Prisma.TransactionClient = this.prisma) {
        const ban = await tx.roomBan.findFirst({
            where: { roomId, ...identity },
            select: { id: true },
        });

        return Boolean(ban);
    }

    banMember(
        roomId: string,
        { userId, guestCredentialHash }: Pick<RoomMember, 'userId' | 'guestCredentialHash'>,
        tx: Prisma.TransactionClient,
    ) {
        return tx.roomBan.create({ data: { roomId, userId, guestCredentialHash }, select: { id: true } });
    }

    findNextHost(roomId: string, departingMemberId: string, connectedSince: Date, tx: Prisma.TransactionClient) {
        return tx.roomMember.findFirst({
            where: {
                roomId,
                id: { not: departingMemberId },
                userId: { not: null },
                lastSeenAt: { gt: connectedSince },
            },
            orderBy: MEMBERSHIP_ORDER,
            select: { userId: true },
        });
    }

    assignHost(roomId: string, hostId: string, tx: Prisma.TransactionClient) {
        return tx.room.update({
            where: { id: roomId },
            data: { hostId },
            select: { id: true },
        });
    }

    touchRoom(roomId: string, lastActiveAt: Date, tx: Prisma.TransactionClient) {
        return tx.room.update({
            where: { id: roomId },
            data: { lastActiveAt },
            select: { id: true },
        });
    }

    setInviteCode(roomId: string, inviteCode: string, tx: Prisma.TransactionClient) {
        return tx.room.update({
            where: { id: roomId },
            data: { inviteCode },
            select: { id: true },
        });
    }

    setSelectedGame(roomId: string, selectedGameId: string, tx: Prisma.TransactionClient) {
        return tx.room.update({
            where: { id: roomId },
            data: { selectedGameId },
            select: { id: true },
        });
    }

    startMatch(roomId: string, activeMatchId: string, lastActiveAt: Date, tx: Prisma.TransactionClient) {
        return tx.room.update({
            where: { id: roomId },
            data: { activeMatchId, lastActiveAt },
            select: { id: true },
        });
    }

    closeRoom(roomId: string, closeReason: RoomCloseReason, tx: Prisma.TransactionClient) {
        return tx.room.update({ where: { id: roomId }, data: { closedAt: new Date(), closeReason }, select: { id: true } });
    }

    finishMatch(roomId: string, matchId: string, tx: Prisma.TransactionClient) {
        return tx.roomMatch.update({
            where: { id: matchId, roomId },
            data: { finishedAt: new Date() },
            select: { id: true },
        });
    }

    listActiveRooms(member: Prisma.RoomMemberWhereInput, idleSince: Date | null) {
        return this.prisma.room.findMany({
            where: {
                closedAt: null,
                lastActiveAt: idleSince ? { gt: idleSince } : undefined,
                members: { some: member },
                matches: { none: { finishedAt: { not: null } } },
            },
            orderBy: [{ lastActiveAt: 'desc' }, { id: 'asc' }],
            take: ROOM_RESUME_LIMIT,
            select: {
                id: true,
                activeMatchId: true,
                selectedGameId: true,
                capacity: true,
                host: { select: { nickname: true } },
                _count: { select: { members: true } },
            },
        });
    }

    findForMember(roomId: string, identity: RoomMemberIdentity) {
        return this.prisma.roomMember.findFirst({
            where: { roomId, ...identity },
            select: {
                id: true,
                userId: true,
                room: {
                    select: {
                        activeMatchId: true,
                        capacity: true,
                        closedAt: true,
                        closeReason: true,
                        hostId: true,
                        inviteCode: true,
                        lastActiveAt: true,
                        selectedGameId: true,
                        members: {
                            orderBy: MEMBERSHIP_ORDER,
                            select: {
                                id: true,
                                userId: true,
                                guestNumber: true,
                                lastSeenAt: true,
                                user: { select: { nickname: true } },
                            },
                        },
                    },
                },
            },
        });
    }
}
