import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { MatchEventsListener } from './match-events.listener.js';
import { MatchStateService } from './match-state.service.js';
import { RoomMatchRepository } from './room-match.repository.js';

@Module({
    imports: [PrismaModule, RoomsModule],
    providers: [RoomMatchRepository, MatchStateService, MatchEventsListener],
    exports: [MatchStateService, MatchEventsListener],
})
export class MatchStateModule {}
