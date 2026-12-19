import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { z } from 'zod';

import { MILLISECONDS_PER_SECOND, SECONDS_PER_HOUR } from '../common/constants/time.js';

const EVENT_TICKET_CONFIG = {
    audience: 'ludora-events',
    expiresInSeconds: SECONDS_PER_HOUR,
} as const;

const eventTicketSchema = z.object({
    roomId: z.uuid(),
    memberId: z.uuid(),
    isGuest: z.boolean(),
});

export type EventTicket = z.infer<typeof eventTicketSchema>;

/**
 * The browser connects to the event stream directly, so it carries this signed ticket
 * instead of the session. It lasts long enough for automatic reconnections; the stream
 * still rechecks the membership on every connection.
 */
@Injectable()
export class EventTicketService {
    constructor(private readonly jwtService: JwtService) {}

    async issue(ticket: EventTicket) {
        const { audience, expiresInSeconds } = EVENT_TICKET_CONFIG;
        const token = await this.jwtService.signAsync(ticket, { audience, expiresIn: expiresInSeconds });

        return { ticket: token, expiresAt: new Date(Date.now() + expiresInSeconds * MILLISECONDS_PER_SECOND).toISOString() };
    }

    async verify(token: string): Promise<EventTicket> {
        try {
            const payload = await this.jwtService.verifyAsync(token, { audience: EVENT_TICKET_CONFIG.audience });
            return eventTicketSchema.parse(payload);
        } catch {
            throw new UnauthorizedException();
        }
    }
}
