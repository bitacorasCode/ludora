import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { ClientIpModule } from '../common/client-ip.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { EventTicketService } from './event-ticket.service.js';
import { EventsController } from './events.controller.js';

@Module({
    imports: [AuthModule, ClientIpModule, RoomsModule],
    controllers: [EventsController],
    providers: [EventTicketService],
})
export class EventsModule {}
