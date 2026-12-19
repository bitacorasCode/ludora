import { randomUUID } from 'node:crypto';

import { ROOM_CLOSE_REASON, ROOM_ERROR_CODES, type RoomCloseReason } from '@ludora/contracts/rooms';
import { ConflictException, ForbiddenException, GoneException, Injectable, NotFoundException } from '@nestjs/common';

import { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomRepository } from './repositories/room.repository.js';
import { getGuestIdentity, type RoomMemberIdentity } from './room-member-identity.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';
import { RoomPresenceService } from './room-presence.service.js';
import type { JoinGuestRoomDto, RoomMemberDto } from './room-requests.js';
import { assertLobbyOpen, getRoomClosure } from './room-state.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

type JoiningMember = { userId: string; guestCredential?: string } | { guestCredential: string };
type RoomReadOptions = { matchId?: string };

const FIRST_GUEST_NUMBER = 1;

@Injectable()
export class RoomsService {
    constructor(
        private readonly roomRepository: RoomRepository,
        private readonly prisma: PrismaService,
        private readonly presence: RoomPresenceService,
        private readonly roomEvents: RoomEventsPublisher,
    ) { }

    create(hostId: string) {
        return this.roomRepository.createWithHost({
            hostId,
            inviteCode: randomUUID(),
        });
    }

    joinAsUser(inviteCode: string, userId: string, guestCredential?: string) {
        return this.join(inviteCode, { userId, guestCredential });
    }

    joinAsGuest({ inviteCode, guestCredential }: JoinGuestRoomDto) {
        return this.join(inviteCode, { guestCredential });
    }

    getForUser(roomId: string, userId: string, options: RoomReadOptions = {}) {
        return this.getForMember(roomId, { userId }, options);
    }

    getForGuest(roomId: string, guestCredential: string, options: RoomReadOptions = {}) {
        return this.getForMember(roomId, getGuestIdentity(roomId, guestCredential), options);
    }

    listForUser(userId: string) {
        return this.listActiveRooms({ userId });
    }

    listForGuest(roomIds: string[], guestCredential: string) {
        return this.listActiveRooms({ OR: roomIds.map((roomId) => ({ roomId, ...getGuestIdentity(roomId, guestCredential) })) });
    }

    finishMatch(roomId: string, matchId: string, tx: Prisma.TransactionClient) {
        return this.roomRepository.finishMatch(roomId, matchId, tx);
    }

    leaveAsUser(roomId: string, memberId: string, userId: string) {
        return this.leave(roomId, memberId, { userId });
    }

    leaveAsGuest(roomId: string, memberId: string, guestCredential: string) {
        return this.leave(roomId, memberId, getGuestIdentity(roomId, guestCredential));
    }

    recordUserPresence(roomId: string, memberId: string, userId: string) {
        return this.presence.record(roomId, memberId, { userId });
    }

    recordGuestPresence(roomId: string, memberId: string, guestCredential: string) {
        return this.presence.record(roomId, memberId, getGuestIdentity(roomId, guestCredential));
    }

    recordStreamPresence(roomId: string, memberId: string, isGuest: boolean) {
        return this.presence.record(roomId, memberId, { id: memberId, userId: isGuest ? null : { not: null } });
    }

    async assertMember(roomId: string, memberId: string, identity: RoomMemberIdentity) {
        const membership = await this.roomRepository.findMemberAccess(roomId, identity);
        if (membership?.id !== memberId) throw new NotFoundException();

        assertRoomAvailable(getRoomClosure(membership.room, getRoomPresenceCutoffs().idleSince));
    }

    async lockMatchForMember(
        roomId: string,
        identity: RoomMemberIdentity,
        { matchId, memberId }: RoomMemberDto & { matchId: string },
        tx: Prisma.TransactionClient,
    ) {
        const room = await this.roomRepository.lockById(roomId, tx);
        const { idleSince } = getRoomPresenceCutoffs();

        if (room?.activeMatchId !== matchId) throw new NotFoundException();

        const membership = await this.roomRepository.findMembership(room.id, identity, tx);

        if (!membership) throw new NotFoundException();
        assertRoomAvailable(getRoomClosure(room, idleSince));
        if (membership.id !== memberId) {
            throw new ConflictException('Your room membership has changed.', {
                errorCode: ROOM_ERROR_CODES.membershipChanged,
            });
        }

        return { id: room.id };
    }

    private join(inviteCode: string, member: JoiningMember) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.roomRepository.lockByInviteCode(inviteCode, tx);
            const now = new Date();
            const { idleSince } = getRoomPresenceCutoffs(now.getTime());

            if (!room || getRoomClosure(room, idleSince)) {
                throw new NotFoundException('This invitation is no longer valid.', {
                    errorCode: ROOM_ERROR_CODES.invitationInvalid,
                });
            }

            const { id, capacity } = room;
            const identity = 'userId' in member
                ? { userId: member.userId }
                : getGuestIdentity(id, member.guestCredential);
            await this.assertNotBanned(id, identity, tx);

            const existingMembership = await this.roomRepository.findMembership(id, identity, tx);

            if (existingMembership && room.activeMatchId) return { id };

            assertLobbyOpen(room.activeMatchId);

            const claimedGuestSeat = 'userId' in member && member.guestCredential
                ? await this.claimGuestSeat(
                    id, member.userId, member.guestCredential, existingMembership?.id, now, tx,
                )
                : false;

            if (!claimedGuestSeat) {
                if (existingMembership) return { id };
                await this.addSeat(id, capacity, identity, tx);
            }

            await this.roomRepository.touchRoom(id, now, tx);
            await this.roomEvents.notifyRoomChanged(id, tx);

            return { id };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async claimGuestSeat(
        roomId: string,
        userId: string,
        guestCredential: string,
        accountMemberId: string | undefined,
        now: Date,
        tx: Prisma.TransactionClient,
    ) {
        const guestIdentity = getGuestIdentity(roomId, guestCredential);
        if (!accountMemberId) await this.assertNotBanned(roomId, guestIdentity, tx);

        const guest = await this.roomRepository.findMembership(roomId, guestIdentity, tx);
        if (!guest) return false;

        if (accountMemberId) await this.roomRepository.removeMember(guest.id, tx);
        await this.roomRepository.assignMemberAccount(accountMemberId ?? guest.id, userId, now, tx);
        return true;
    }

    private async addSeat(roomId: string, capacity: number, identity: RoomMemberIdentity, tx: Prisma.TransactionClient) {
        const members = await this.roomRepository.countMembers(roomId, tx);
        if (members >= capacity) {
            throw new ConflictException('This room is full.', { errorCode: ROOM_ERROR_CODES.full });
        }

        const newMember = 'userId' in identity
            ? identity
            : { ...identity, guestNumber: await this.getAvailableGuestNumber(roomId, tx) };
        await this.roomRepository.addMember(roomId, newMember, tx);
    }

    private async getAvailableGuestNumber(roomId: string, tx: Prisma.TransactionClient) {
        const guests = await this.roomRepository.findGuestNumbers(roomId, tx);
        let guestNumber = FIRST_GUEST_NUMBER;

        for (const guest of guests) {
            if (guest.guestNumber !== guestNumber) break;
            guestNumber += 1;
        }

        return guestNumber;
    }

    private leave(roomId: string, memberId: string, identity: RoomMemberIdentity) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.roomRepository.lockById(roomId, tx);
            const { connectedSince, idleSince } = getRoomPresenceCutoffs();

            if (!room || getRoomClosure(room, idleSince)) return { accepted: true };

            const membership = await this.roomRepository.findMembership(room.id, identity, tx);

            if (!membership) return { accepted: true };
            if (membership.id !== memberId) {
                throw new ConflictException('Your room membership has changed.', {
                    errorCode: ROOM_ERROR_CODES.membershipChanged,
                });
            }

            assertLobbyOpen(room.activeMatchId);

            if ('userId' in identity && identity.userId === room.hostId) {
                const nextHost = await this.roomRepository.findNextHost(room.id, membership.id, connectedSince, tx);

                if (!nextHost?.userId) {
                    await this.roomRepository.closeRoom(room.id, ROOM_CLOSE_REASON.hostUnavailable, tx);
                    await this.roomEvents.notifyRoomChanged(room.id, tx);
                    return { accepted: true };
                }

                await this.roomRepository.assignHost(room.id, nextHost.userId, tx);
            }

            await this.roomRepository.removeMember(membership.id, tx);
            await this.roomEvents.notifyRoomChanged(room.id, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async listActiveRooms(member: Prisma.RoomMemberWhereInput) {
        const rooms = await this.roomRepository.listActiveRooms(member, getRoomPresenceCutoffs().idleSince);

        return rooms.map(({ host, _count: { members }, ...room }) => ({
            ...room, hostNickname: host.nickname, memberCount: members,
        }));
    }

    private async getForMember(roomId: string, identity: RoomMemberIdentity, { matchId }: RoomReadOptions) {
        const membership = await this.roomRepository.findForMember(roomId, identity);
        const { connectedSince, idleSince } = getRoomPresenceCutoffs();

        if (!membership) {
            await this.assertNotBanned(roomId, identity);
            throw new NotFoundException();
        }

        const { room, id: memberId, userId } = membership;

        // Finished matches stay readable so players can review the result.
        if (matchId && matchId !== room.activeMatchId) throw new NotFoundException();

        assertRoomAvailable(getRoomClosure(room, idleSince));

        return {
            activeMatchId: room.activeMatchId,
            capacity: room.capacity,
            inviteCode: !room.activeMatchId && userId === room.hostId ? room.inviteCode : null,
            selectedGameId: room.selectedGameId,
            viewer: { memberId, isGuest: userId === null },
            members: room.members.map((member) => ({
                id: member.id,
                name: member.user?.nickname ?? null,
                guestNumber: member.guestNumber,
                isHost: member.userId === room.hostId,
                isRegistered: member.userId !== null,
                isConnected: member.lastSeenAt > connectedSince,
            })),
        };
    }

    private async assertNotBanned(roomId: string, identity: RoomMemberIdentity, tx?: Prisma.TransactionClient) {
        if (await this.roomRepository.isBanned(roomId, identity, tx)) {
            throw new ForbiddenException('The host removed you from this room.', {
                errorCode: ROOM_ERROR_CODES.playerRemoved,
            });
        }
    }
}

function assertRoomAvailable(closure: RoomCloseReason | null) {
    if (closure === ROOM_CLOSE_REASON.inactive) {
        throw new GoneException('This room closed due to inactivity.', { errorCode: ROOM_ERROR_CODES.inactive });
    }
    if (closure) {
        throw new GoneException('This room is closed.', { errorCode: ROOM_ERROR_CODES.closed });
    }
}
