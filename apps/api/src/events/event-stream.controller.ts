import { EVENT_STREAM_PATH } from '@ludora/contracts/events';
import { Controller, Header, Query, Sse, UseGuards } from '@nestjs/common';

import { AllowDirectAccess } from '../common/decorators/index.js';
import { RateLimitGuard } from '../common/guards/index.js';
import { EventStreamService } from './event-stream.service.js';

// The only route browsers call directly; the ticket stands in for the session.
@Controller(EVENT_STREAM_PATH)
export class EventStreamController {
    constructor(private readonly streams: EventStreamService) {}

    @Sse()
    @AllowDirectAccess()
    @UseGuards(RateLimitGuard)
    @Header('X-Accel-Buffering', 'no')
    stream(@Query('ticket') ticket?: string) {
        return this.streams.open(ticket);
    }
}
