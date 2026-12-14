import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { ClientIpModule } from '../common/client-ip.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { EventStreamController } from './event-stream.controller.js';
import { EventStreamService } from './event-stream.service.js';
import { EventTicketService } from './event-ticket.service.js';
import { EventsController } from './events.controller.js';
import { RoomEventsModule } from './room-events.module.js';

@Module({
    imports: [AuthModule, ClientIpModule, RoomsModule, RoomEventsModule],
    controllers: [EventsController, EventStreamController],
    providers: [EventTicketService, EventStreamService],
})
export class EventsModule {}
