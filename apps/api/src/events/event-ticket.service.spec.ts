import { HttpStatus } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { vi } from 'vitest';

import { HOST_MEMBER_ID, ROOM_ID, ROOM_TIME } from '../../test/fixtures/rooms.js';
import { MILLISECONDS_PER_SECOND, SECONDS_PER_HOUR } from '../common/constants/time.js';
import { EventTicketService } from './event-ticket.service.js';

const member = { roomId: ROOM_ID, memberId: HOST_MEMBER_ID };
const audience = 'ludora-events';

describe('EventTicketService', () => {
    const jwt = new JwtService({ secret: 'event-ticket-test-key' });
    const service = new EventTicketService(jwt);

    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['Date'] });
        vi.setSystemTime(ROOM_TIME);
    });

    afterEach(() => vi.useRealTimers());

    it('issues a signed ticket for just the room and member and reports its JWT expiration', async () => {
        const { ticket, expiresAt } = await service.issue(member);
        const expectedExpiry = ROOM_TIME.getTime() + SECONDS_PER_HOUR * MILLISECONDS_PER_SECOND;
        const payload = await jwt.verifyAsync(ticket, { audience });

        expect(payload).toMatchObject({ ...member, aud: audience, exp: expectedExpiry / MILLISECONDS_PER_SECOND });
        expect(expiresAt).toBe(new Date(expectedExpiry).toISOString());
        await expect(service.verify(ticket)).resolves.toEqual(member);
    });

    it('rejects a signed token meant for a different audience', async () => {
        const token = await jwt.signAsync(member, { audience: 'another-service' });

        await expect(service.verify(token)).rejects.toMatchObject({ status: HttpStatus.UNAUTHORIZED });
    });

    it('rejects an invalid room identifier even in a signed event token', async () => {
        const token = await jwt.signAsync({ ...member, roomId: 'not-a-uuid' }, { audience });

        await expect(service.verify(token)).rejects.toMatchObject({ status: HttpStatus.UNAUTHORIZED });
    });

    it('accepts a ticket before its expiration and rejects it at the deadline', async () => {
        const { ticket, expiresAt } = await service.issue(member);
        const expiresAtMs = Date.parse(expiresAt);
        vi.setSystemTime(expiresAtMs - MILLISECONDS_PER_SECOND);
        await expect(service.verify(ticket)).resolves.toEqual(member);

        vi.setSystemTime(expiresAtMs);
        await expect(service.verify(ticket)).rejects.toMatchObject({ status: HttpStatus.UNAUTHORIZED });
    });
});
