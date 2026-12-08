import { EVENT_TYPE, type MatchUpdatedEvent } from '@ludora/contracts/events';
import { HttpException, HttpStatus, Injectable, type MessageEvent } from '@nestjs/common';
import { concatMap, filter, finalize, interval, map, merge, type Observable, share, takeUntil, takeWhile } from 'rxjs';

import { MILLISECONDS_PER_SECOND } from '../common/constants/time.js';
import { MatchEventsListener } from '../games/shared/match-events.listener.js';
import { RoomsService } from '../rooms/rooms.service.js';
import { EventTicketService } from './event-ticket.service.js';

// Keeps proxies from closing an idle stream; each ping also rechecks the membership.
const PING_INTERVAL_MS = 25 * MILLISECONDS_PER_SECOND;
// Enough for a player with several tabs, without letting one member hold many streams.
const MAX_STREAMS_PER_MEMBER = 5;

@Injectable()
export class EventStreamService {
    private readonly openStreams = new Map<string, number>();

    constructor(
        private readonly tickets: EventTicketService,
        private readonly rooms: RoomsService,
        private readonly matchEvents: MatchEventsListener,
    ) {}

    async open(ticket: string | undefined): Promise<Observable<MessageEvent>> {
        const { roomId, memberId } = await this.tickets.verify(ticket ?? '');
        await this.rooms.assertMember(roomId, memberId);

        const streamCount = this.openStreams.get(memberId) ?? 0;
        if (streamCount >= MAX_STREAMS_PER_MEMBER) throw new HttpException('Too many open event streams.', HttpStatus.TOO_MANY_REQUESTS);
        this.openStreams.set(memberId, streamCount + 1);

        const membershipChecks = interval(PING_INTERVAL_MS).pipe(
            concatMap(() => this.rooms.assertMember(roomId, memberId).then(() => true, () => false)),
            share(),
        );
        const pings = membershipChecks.pipe(takeWhile(Boolean), map((): MessageEvent => ({ type: EVENT_TYPE.ping, data: '' })));
        const membershipLost = membershipChecks.pipe(filter((isMember) => !isMember));
        const matchUpdates = this.matchEvents.updates$.pipe(
            filter((update) => update.roomId === roomId),
            map(({ matchId, revision }): MessageEvent => ({
                type: EVENT_TYPE.matchUpdated,
                id: String(revision),
                data: { matchId, revision } satisfies MatchUpdatedEvent,
            })),
        );

        return merge(matchUpdates, pings).pipe(
            takeUntil(membershipLost),
            finalize(() => this.releaseStream(memberId)),
        );
    }

    private releaseStream(memberId: string) {
        const remaining = (this.openStreams.get(memberId) ?? 1) - 1;
        if (remaining > 0) this.openStreams.set(memberId, remaining);
        else this.openStreams.delete(memberId);
    }
}
