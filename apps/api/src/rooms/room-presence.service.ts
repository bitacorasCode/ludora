import { ROOM_CLOSE_REASON } from '@ludora/contracts/rooms';
import { Injectable, Logger, NotFoundException, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';

import { getErrorTrace } from '../common/observability/error-details.js';
import { RoomEventsPublisher } from '../events/room-events.publisher.js';
import type { Prisma, Room } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { RoomRepository } from './repositories/room.repository.js';
import { RoomPresenceRepository } from './repositories/room-presence.repository.js';
import type { RoomMemberIdentity, TicketMemberIdentity } from './room-member-identity.js';
import { getRoomPresenceCutoffs, ROOM_CLEANUP_INTERVAL_MS } from './room-presence.config.js';
import { getRoomClosure } from './room-state.js';
import { ROOM_TRANSACTION_OPTIONS } from './room-transaction.js';

type RoomPresenceCutoffs = ReturnType<typeof getRoomPresenceCutoffs>;

@Injectable()
export class RoomPresenceService implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(RoomPresenceService.name);
    private cleanupTimer?: ReturnType<typeof setInterval>;
    private activeCleanup?: Promise<void>;

    constructor(
        private readonly rooms: RoomRepository,
        private readonly presence: RoomPresenceRepository,
        private readonly prisma: PrismaService,
        private readonly roomEvents: RoomEventsPublisher,
    ) {}

    onApplicationBootstrap(): void {
        this.cleanupTimer = setInterval(() => {
            this.activeCleanup ??= this.cleanUpRooms()
                .catch((error: unknown) => this.logger.error('Room cleanup failed.', getErrorTrace(error)))
                .finally(() => { this.activeCleanup = undefined; });
        }, ROOM_CLEANUP_INTERVAL_MS).unref();
    }

    async onModuleDestroy(): Promise<void> {
        clearInterval(this.cleanupTimer);
        await this.activeCleanup;
    }

    async record(roomId: string, memberId: string, identity: RoomMemberIdentity | TicketMemberIdentity) {
        const accepted = await this.prisma.$transaction(async (tx) => {
            const room = await this.rooms.lockById(roomId, tx);
            const now = new Date();
            const cutoffs = getRoomPresenceCutoffs(now.getTime());

            if (!room || getRoomClosure(room, cutoffs.idleSince)) return false;

            const member = await this.rooms.findMembership(room.id, identity, tx);

            if (member?.id !== memberId) return false;

            if (
                !room.activeMatchId
                && member.lastSeenAt <= cutoffs.inactiveSince
                && await this.presence.hasConnectedMember(room.id, cutoffs.connectedSince, tx)
            ) {
                await this.releaseInactiveMembers(room, cutoffs, tx);
                return false;
            }

            await this.presence.touchMember(memberId, now, tx);
            await this.rooms.touchRoom(room.id, now, tx);
            // Other members see a returning member reconnect; a routine heartbeat changes nothing they see.
            if (member.lastSeenAt <= cutoffs.connectedSince) await this.roomEvents.notifyRoomChanged(room.id, tx);

            return room.activeMatchId ? true : this.releaseInactiveMembers(room, cutoffs, tx);
        }, ROOM_TRANSACTION_OPTIONS);

        if (!accepted) throw new NotFoundException('This room membership is no longer available.');

        return { accepted: true };
    }

    private async releaseInactiveMembers(
        room: Pick<Room, 'id' | 'hostId'>,
        { connectedSince, inactiveSince }: RoomPresenceCutoffs,
        tx: Prisma.TransactionClient,
    ) {
        const inactive = await this.presence.findInactiveMembers(room.id, inactiveSince, tx);

        if (!inactive.length) return true;

        const departingHost = inactive.find(({ userId }) => userId === room.hostId);

        if (departingHost) {
            const successor = await this.rooms.findNextHost(room.id, departingHost.id, connectedSince, tx);

            if (!successor?.userId) {
                await this.rooms.closeRoom(room.id, ROOM_CLOSE_REASON.hostUnavailable, tx);
                await this.roomEvents.notifyRoomChanged(room.id, tx);
                return false;
            }

            await this.rooms.assignHost(room.id, successor.userId, tx);
        }

        await this.presence.removeMembers(room.id, inactive.map(({ id }) => id), tx);
        await this.roomEvents.notifyRoomChanged(room.id, tx);

        return true;
    }

    // Rooms close for inactivity only after every member has been disconnected for a while, so nobody is listening.
    private async cleanUpRooms() {
        const now = new Date();
        const { idleSince, closedBefore } = getRoomPresenceCutoffs(now.getTime());
        if (idleSince) await this.presence.closeIdleRooms(idleSince, now);
        await this.presence.deleteClosedRooms(closedBefore);
    }
}
