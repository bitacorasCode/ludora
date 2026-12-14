import { Module } from '@nestjs/common';

import { RoomEventsModule } from '../../events/room-events.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { MatchStateService } from './match-state.service.js';
import { RoomMatchRepository } from './room-match.repository.js';

@Module({
    imports: [PrismaModule, RoomsModule, RoomEventsModule],
    providers: [RoomMatchRepository, MatchStateService],
    exports: [MatchStateService],
})
export class MatchStateModule {}
