import { randomUUID } from 'node:crypto';

import { EVENT_PING_INTERVAL_MS, EVENT_TYPE } from '@ludora/contracts/events';
import { HttpStatus, type MessageEvent, NotFoundException } from '@nestjs/common';
import { Subject } from 'rxjs';
import { vi } from 'vitest';

import { GUEST_MEMBER_ID, HOST_MEMBER_ID, MATCH_ID, ROOM_ID } from '../../test/fixtures/rooms.js';
import type { RoomsService } from '../rooms/rooms.service.js';
import { EventStreamService } from './event-stream.service.js';
import type { EventTicketService } from './event-ticket.service.js';
import { ROOM_EVENT_KIND, type RoomEvent } from './room-events.js';
import type { RoomEventsListener } from './room-events.listener.js';

const ticket = 'signed-room-ticket';

describe('EventStreamService', () => {
    let service: EventStreamService;
    let events$: Subject<RoomEvent>;
    const verify = vi.fn<EventTicketService['verify']>();
    const recordStreamPresence = vi.fn<RoomsService['recordStreamPresence']>();

    beforeEach(() => {
        vi.useFakeTimers();
        verify.mockReset().mockResolvedValue({ roomId: ROOM_ID, memberId: HOST_MEMBER_ID });
        recordStreamPresence.mockReset().mockResolvedValue({ accepted: true });
        events$ = new Subject<RoomEvent>();
        service = new EventStreamService(
            { verify } as unknown as EventTicketService,
            { recordStreamPresence } as unknown as RoomsService,
            { events$ } as unknown as RoomEventsListener,
        );
    });

    afterEach(() => {
        service.onModuleDestroy();
        vi.useRealTimers();
    });

    async function listen(streamTicket = ticket) {
        const stream = await service.open(streamTicket);
        const receive = vi.fn<(event: MessageEvent) => void>();
        const complete = vi.fn();
        const subscription = stream.subscribe({ next: receive, complete });

        return { receive, complete, subscription };
    }

    it('checks membership before opening and forwards only updates for that room', async () => {
        const { receive } = await listen();
        const revision = 12;

        expect(verify).toHaveBeenCalledExactlyOnceWith(ticket);
        expect(recordStreamPresence).toHaveBeenCalledExactlyOnceWith(ROOM_ID, HOST_MEMBER_ID);
        expect(verify).toHaveBeenCalledBefore(recordStreamPresence);
        events$.next({ kind: ROOM_EVENT_KIND.matchChanged, roomId: randomUUID(), matchId: randomUUID(), revision });
        events$.next({ kind: ROOM_EVENT_KIND.roomChanged, roomId: randomUUID() });
        expect(receive).not.toHaveBeenCalled();

        events$.next({ kind: ROOM_EVENT_KIND.matchChanged, roomId: ROOM_ID, matchId: MATCH_ID, revision });
        expect(receive).toHaveBeenCalledExactlyOnceWith({
            type: EVENT_TYPE.matchUpdated, id: String(revision), data: { matchId: MATCH_ID, revision },
        });
    });

    it('forwards room changes as data-free notices', async () => {
        const { receive } = await listen();

        events$.next({ kind: ROOM_EVENT_KIND.roomChanged, roomId: ROOM_ID });

        expect(receive).toHaveBeenCalledExactlyOnceWith({ type: EVENT_TYPE.roomUpdated, data: '' });
    });

    it('refuses a former member before subscribing to any changes', async () => {
        recordStreamPresence.mockRejectedValueOnce(new NotFoundException());

        await expect(service.open(ticket)).rejects.toMatchObject({ status: HttpStatus.NOT_FOUND });
    });

    it('pings periodically and completes when the membership recheck fails', async () => {
        const { receive, complete, subscription } = await listen();

        await vi.advanceTimersByTimeAsync(EVENT_PING_INTERVAL_MS);
        expect(recordStreamPresence).toHaveBeenCalledTimes(2);
        expect(recordStreamPresence).toHaveBeenLastCalledWith(ROOM_ID, HOST_MEMBER_ID);
        expect(receive).toHaveBeenCalledExactlyOnceWith({ type: EVENT_TYPE.ping, data: '' });

        recordStreamPresence.mockRejectedValueOnce(new NotFoundException());
        await vi.advanceTimersByTimeAsync(EVENT_PING_INTERVAL_MS);
        expect(complete).toHaveBeenCalledOnce();
        expect(subscription.closed).toBe(true);

        events$.next({ kind: ROOM_EVENT_KIND.matchChanged, roomId: ROOM_ID, matchId: MATCH_ID, revision: 12 });
        await vi.advanceTimersByTimeAsync(EVENT_PING_INTERVAL_MS);
        expect(receive).toHaveBeenCalledOnce();
        expect(recordStreamPresence).toHaveBeenCalledTimes(3);
    });

    it('allows five streams per member and frees a slot when a tab disconnects', async () => {
        const streams = await Promise.all(Array.from({ length: 5 }, () => listen()));
        await expect(service.open(ticket)).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });

        verify.mockResolvedValueOnce({ roomId: ROOM_ID, memberId: GUEST_MEMBER_ID });
        const otherMember = await listen('another-signed-ticket');
        expect(otherMember.subscription.closed).toBe(false);

        streams[0].subscription.unsubscribe();
        const replacement = await listen();
        expect(replacement.subscription.closed).toBe(false);
        await expect(service.open(ticket)).rejects.toMatchObject({ status: HttpStatus.TOO_MANY_REQUESTS });
    });

    it('completes all streams and cancels their checks on module shutdown', async () => {
        const streams = await Promise.all([listen(), listen()]);
        service.onModuleDestroy();

        await vi.advanceTimersByTimeAsync(EVENT_PING_INTERVAL_MS);
        for (const { complete, receive, subscription } of streams) {
            expect(complete).toHaveBeenCalledOnce();
            expect(receive).not.toHaveBeenCalled();
            expect(subscription.closed).toBe(true);
        }
        expect(recordStreamPresence).toHaveBeenCalledTimes(2);
    });
});
