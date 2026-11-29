import { createHmac, randomUUID } from 'node:crypto';

import type { MatchOpening } from '@ludora/contracts/games/defend-the-attack';
import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';

import { CRYPTO_ENCODING, HASH_ALGORITHM } from '../common/constants/crypto.js';
import type { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { chooseOpeningColor, recordOpeningRoll } from './match/defend-the-attack-opening.js';
import { recordInitialPlacement } from './match/initial-placement.js';
import { type RoomMemberIdentity, RoomRepository } from './repositories/room.repository.js';
import { RoomMatchRepository } from './repositories/room-match.repository.js';
import { getRoomPresenceCutoffs } from './room-presence.config.js';
import { RoomPresenceService } from './room-presence.service.js';
import type {
    GuestInitialPlacementDto,
    GuestOpeningColorDto,
    GuestOpeningRollDto,
    InitialPlacementDto,
    JoinGuestRoomDto,
    OpeningColorDto,
    OpeningRollDto,
} from './room-requests.js';
import { assertLobbyOpen } from './room-state.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

type JoiningMember = { userId: string } | { guestCredential: string };

const FIRST_GUEST_NUMBER = 1;

function getGuestIdentity(roomId: string, guestCredential: string) {
    const guestCredentialHash = createHmac(HASH_ALGORITHM.sha256, guestCredential)
        .update(roomId.toLowerCase())
        .digest(CRYPTO_ENCODING.hex);

    return { guestCredentialHash };
}

@Injectable()
export class RoomsService {
    constructor(
        private readonly roomRepository: RoomRepository,
        private readonly matches: RoomMatchRepository,
        private readonly prisma: PrismaService,
        private readonly presence: RoomPresenceService,
    ) { }

    create(hostId: string) {
        return this.roomRepository.createWithHost({
            hostId,
            inviteCode: randomUUID(),
        });
    }

    joinAsUser(inviteCode: string, userId: string) {
        return this.join(inviteCode, { userId });
    }

    joinAsGuest({ inviteCode, guestCredential }: JoinGuestRoomDto) {
        return this.join(inviteCode, { guestCredential });
    }

    getForUser(roomId: string, userId: string) {
        return this.getForMember(roomId, { userId });
    }

    getForGuest(roomId: string, guestCredential: string) {
        return this.getForMember(roomId, getGuestIdentity(roomId, guestCredential));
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

    rollOpeningAsUser(roomId: string, userId: string, data: OpeningRollDto) {
        return this.updateOpening(roomId, { userId }, data, (opening) => recordOpeningRoll(opening, data.memberId, data.round));
    }

    rollOpeningAsGuest(roomId: string, { guestCredential, ...data }: GuestOpeningRollDto) {
        return this.updateOpening(roomId, getGuestIdentity(roomId, guestCredential), data,
            (opening) => recordOpeningRoll(opening, data.memberId, data.round));
    }

    chooseColorAsUser(roomId: string, userId: string, data: OpeningColorDto) {
        return this.updateOpening(roomId, { userId }, data, (opening) => chooseOpeningColor(opening, data.memberId, data.color));
    }

    chooseColorAsGuest(roomId: string, { guestCredential, ...data }: GuestOpeningColorDto) {
        return this.updateOpening(roomId, getGuestIdentity(roomId, guestCredential), data,
            (opening) => chooseOpeningColor(opening, data.memberId, data.color));
    }

    placeInitialReinforcementsAsUser(roomId: string, userId: string, data: InitialPlacementDto) {
        return this.updateOpening(roomId, { userId }, data,
            (opening) => recordInitialPlacement(opening, data.memberId, data.placements));
    }

    placeInitialReinforcementsAsGuest(roomId: string, { guestCredential, ...data }: GuestInitialPlacementDto) {
        return this.updateOpening(roomId, getGuestIdentity(roomId, guestCredential), data,
            (opening) => recordInitialPlacement(opening, data.memberId, data.placements));
    }

    private updateOpening(
        roomId: string,
        identity: RoomMemberIdentity,
        { matchId, memberId }: Pick<OpeningRollDto, 'matchId' | 'memberId'>,
        update: (opening: MatchOpening) => MatchOpening,
    ) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.roomRepository.lockById(roomId, tx);
            const { idleSince } = getRoomPresenceCutoffs();

            if (room?.activeMatchId !== matchId || room.lastActiveAt <= idleSince) throw new NotFoundException();

            const membership = await this.roomRepository.findMembership(room.id, identity, tx);

            if (!membership) throw new NotFoundException();
            if (membership.id !== memberId) {
                throw new ConflictException('Your room membership has changed.', {
                    errorCode: ROOM_ERROR_CODES.membershipChanged,
                });
            }

            const opening = await this.matches.findOpening(room.id, matchId, tx);

            if (!opening) throw new NotFoundException();

            const next = update(opening);

            if (next !== opening) await this.matches.updateOpening(room.id, matchId, next, tx);

            return next;
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private join(inviteCode: string, member: JoiningMember) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.roomRepository.lockByInviteCode(inviteCode, tx);
            const now = new Date();
            const { idleSince } = getRoomPresenceCutoffs(now.getTime());

            if (!room || room.lastActiveAt <= idleSince) {
                throw new NotFoundException('This invitation is no longer valid.', {
                    errorCode: ROOM_ERROR_CODES.invitationInvalid,
                });
            }

            const { id, capacity } = room;
            const identity = 'userId' in member
                ? member
                : getGuestIdentity(id, member.guestCredential);
            await this.assertNotBanned(id, identity, tx);

            const existingMembership = await this.roomRepository.findMembership(id, identity, tx);

            if (existingMembership) return { id };

            assertLobbyOpen(room.activeMatchId);

            const members = await this.roomRepository.countMembers(id, tx);

            if (members >= capacity) {
                throw new ConflictException('This room is full.', { errorCode: ROOM_ERROR_CODES.full });
            }

            const newMember = 'userId' in identity
                ? identity
                : { ...identity, guestNumber: await this.getAvailableGuestNumber(id, tx) };
            await this.roomRepository.addMember(id, newMember, tx);
            await this.roomRepository.touchRoom(id, now, tx);

            return { id };
        }, ROOM_TRANSACTION_OPTIONS);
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

            if (!room || room.lastActiveAt <= idleSince) return { accepted: true };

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
                    await this.roomRepository.deleteRoom(room.id, tx);
                    return { accepted: true };
                }

                await this.roomRepository.assignHost(room.id, nextHost.userId, tx);
            }

            await this.roomRepository.removeMember(membership.id, tx);

            return { accepted: true };
        }, ROOM_TRANSACTION_OPTIONS);
    }

    private async getForMember(roomId: string, identity: RoomMemberIdentity) {
        const membership = await this.roomRepository.findForMember(roomId, identity);
        const { connectedSince, idleSince } = getRoomPresenceCutoffs();

        if (!membership) {
            await this.assertNotBanned(roomId, identity);
            throw new NotFoundException();
        }

        const { room, id: memberId, userId } = membership;

        if (room.lastActiveAt <= idleSince) throw new NotFoundException();

        const matchOpening = room.activeMatchId
            ? await this.matches.findOpening(roomId, room.activeMatchId)
            : null;

        return {
            activeMatchId: room.activeMatchId,
            matchOpening,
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
