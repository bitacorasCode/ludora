import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { ClientIpModule } from '../common/client-ip.module.js';
import { RoomEventsModule } from '../events/room-events.module.js';
import { PrismaModule } from '../prisma/prisma.module.js';
import { RoomRepository } from './repositories/room.repository.js';
import { RoomPresenceRepository } from './repositories/room-presence.repository.js';
import { RoomModerationService } from './room-moderation.service.js';
import { RoomPresenceService } from './room-presence.service.js';
import { RoomsController } from './rooms.controller.js';
import { RoomsService } from './rooms.service.js';

@Module({
    imports: [AuthModule, ClientIpModule, PrismaModule, RoomEventsModule],
    controllers: [RoomsController],
    providers: [RoomRepository, RoomPresenceRepository, RoomModerationService, RoomPresenceService, RoomsService],
    exports: [RoomModerationService, RoomsService],
})
export class RoomsModule { }
