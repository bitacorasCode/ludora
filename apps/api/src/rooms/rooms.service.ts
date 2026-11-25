import { createHmac, randomUUID } from 'node:crypto';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';

import { CRYPTO_ENCODING, HASH_ALGORITHM } from '../common/constants/crypto.js';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { type RoomMemberIdentity, RoomRepository } from './repositories/room.repository.js';
import type { JoinGuestRoomDto } from './room-requests.js';

type JoiningMember = { userId: string } | { guestCredential: string; guestName: string };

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
        private readonly prisma: PrismaService,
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

    joinAsGuest({ inviteCode, guestCredential, guestName }: JoinGuestRoomDto) {
        return this.join(inviteCode, { guestCredential, guestName });
    }

    getForUser(roomId: string, userId: string) {
        return this.getForMember(roomId, { userId });
    }

    getForGuest(roomId: string, guestCredential: string) {
        return this.getForMember(roomId, getGuestIdentity(roomId, guestCredential));
    }

    private join(inviteCode: string, member: JoiningMember) {
        return this.prisma.$transaction(async (tx) => {
            const room = await this.roomRepository.lockByInviteCode(inviteCode, tx);

            if (!room) {
                throw new NotFoundException('This invitation is no longer valid.', {
                    errorCode: ROOM_ERROR_CODES.invitationInvalid,
                });
            }

            const { id, capacity } = room;
            const newMember = 'userId' in member
                ? member
                : { ...getGuestIdentity(id, member.guestCredential), guestName: member.guestName };
            const identity = 'userId' in newMember
                ? newMember
                : { guestCredentialHash: newMember.guestCredentialHash };
            const existingMembership = await this.roomRepository.findMembership(id, identity, tx);

            if (existingMembership) return { id };

            const members = await this.roomRepository.countMembers(id, tx);

            if (members >= capacity) {
                throw new ConflictException('This room is full.', { errorCode: ROOM_ERROR_CODES.full });
            }

            await this.roomRepository.addMember(id, newMember, tx);

            return { id };
        }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted });
    }

    private async getForMember(roomId: string, identity: RoomMemberIdentity) {
        const room = await this.roomRepository.findForMember(roomId, identity);

        if (!room) throw new NotFoundException();

        const isHost = 'userId' in identity && identity.userId === room.hostId;

        return {
            capacity: room.capacity,
            inviteCode: isHost ? room.inviteCode : null,
            members: room.members.map((member) => ({
                id: member.id,
                name: member.user?.nickname ?? member.guestName,
                isHost: member.userId === room.hostId,
            })),
        };
    }
}
