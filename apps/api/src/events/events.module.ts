import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { ClientIpModule } from '../common/client-ip.module.js';
import { MatchStateModule } from '../games/shared/match-state.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { EventStreamController } from './event-stream.controller.js';
import { EventStreamService } from './event-stream.service.js';
import { EventTicketService } from './event-ticket.service.js';
import { EventsController } from './events.controller.js';

@Module({
    imports: [AuthModule, ClientIpModule, RoomsModule, MatchStateModule],
    controllers: [EventsController, EventStreamController],
    providers: [EventTicketService, EventStreamService],
})
export class EventsModule {}
