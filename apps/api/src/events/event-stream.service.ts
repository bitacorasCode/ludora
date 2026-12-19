import { EVENT_PING_INTERVAL_MS, EVENT_TYPE, type MatchUpdatedEvent } from '@ludora/contracts/events';
import { HttpException, HttpStatus, Injectable, type MessageEvent, type OnModuleDestroy } from '@nestjs/common';
import { concatMap, defer, filter, finalize, interval, map, merge, type Observable, ReplaySubject, share, takeUntil, takeWhile } from 'rxjs';

import { RoomsService } from '../rooms/rooms.service.js';
import { EventTicketService } from './event-ticket.service.js';
import { ROOM_EVENT_KIND, type RoomEvent } from './room-events.js';
import { RoomEventsListener } from './room-events.listener.js';

// Enough for a player with several tabs, without letting one member hold many streams.
const MAX_STREAMS_PER_MEMBER = 5;

@Injectable()
export class EventStreamService implements OnModuleDestroy {
    private readonly openStreams = new Map<string, number>();
    // Setup may finish after shutdown, so retain the signal for late subscribers.
    private readonly shutdown = new ReplaySubject<void>(1);

    constructor(
        private readonly tickets: EventTicketService,
        private readonly rooms: RoomsService,
        private readonly roomEvents: RoomEventsListener,
    ) {}

    async open(ticket: string | undefined): Promise<Observable<MessageEvent>> {
        const { roomId, memberId, isGuest } = await this.tickets.verify(ticket ?? '');
        await this.rooms.recordStreamPresence(roomId, memberId, isGuest);

        // Nest may skip the subscription if the client disconnects during setup.
        return defer(() => {
            const streamCount = this.openStreams.get(memberId) ?? 0;
            if (streamCount >= MAX_STREAMS_PER_MEMBER) {
                throw new HttpException('Too many open event streams.', HttpStatus.TOO_MANY_REQUESTS);
            }

            // Pings keep proxies from closing an idle stream and renew presence while the member has access.
            const membershipChecks = interval(EVENT_PING_INTERVAL_MS).pipe(
                concatMap(() => this.rooms.recordStreamPresence(roomId, memberId, isGuest).then(() => true, () => false)),
                share(),
            );
            const pings = membershipChecks.pipe(takeWhile(Boolean), map((): MessageEvent => ({ type: EVENT_TYPE.ping, data: '' })));
            const membershipLost = membershipChecks.pipe(filter((isMember) => !isMember));
            const roomUpdates = this.roomEvents.events$.pipe(
                filter((event) => event.roomId === roomId),
                map(toMessageEvent),
            );

            this.openStreams.set(memberId, streamCount + 1);
            return merge(roomUpdates, pings).pipe(
                takeUntil(membershipLost),
                finalize(() => this.releaseStream(memberId)),
            );
        }).pipe(takeUntil(this.shutdown));
    }

    // An open stream never ends on its own, so the HTTP server would wait for it forever on shutdown.
    onModuleDestroy() {
        this.shutdown.next();
        this.shutdown.complete();
    }

    private releaseStream(memberId: string) {
        const remaining = (this.openStreams.get(memberId) ?? 1) - 1;
        if (remaining > 0) this.openStreams.set(memberId, remaining);
        else this.openStreams.delete(memberId);
    }
}

function toMessageEvent(event: RoomEvent): MessageEvent {
    switch (event.kind) {
        case ROOM_EVENT_KIND.roomChanged:
            return { type: EVENT_TYPE.roomUpdated, data: '' };
        case ROOM_EVENT_KIND.matchChanged: {
            const { matchId, revision } = event;
            return { type: EVENT_TYPE.matchUpdated, id: String(revision), data: { matchId, revision } satisfies MatchUpdatedEvent };
        }
    }
}
