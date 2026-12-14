import { Injectable } from '@nestjs/common';

import type { Prisma } from '../generated/prisma/client.js';
import { type MatchChangedEvent, ROOM_EVENT_KIND, ROOM_EVENTS_CHANNEL, type RoomEvent } from './room-events.js';

/** Notifies inside the caller's transaction, so PostgreSQL delivers the notice only if the change commits. */
@Injectable()
export class RoomEventsPublisher {
    notifyRoomChanged(roomId: string, tx: Prisma.TransactionClient) {
        return this.notify({ kind: ROOM_EVENT_KIND.roomChanged, roomId }, tx);
    }

    notifyMatchChanged({ roomId, matchId, revision }: Omit<MatchChangedEvent, 'kind'>, tx: Prisma.TransactionClient) {
        return this.notify({ kind: ROOM_EVENT_KIND.matchChanged, roomId, matchId, revision }, tx);
    }

    private notify(event: RoomEvent, tx: Prisma.TransactionClient) {
        return tx.$executeRaw`SELECT pg_notify(${ROOM_EVENTS_CHANNEL}, ${JSON.stringify(event)})`;
    }
}
