import { Module } from '@nestjs/common';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { MatchStateService } from './match-state.service.js';
import { RoomMatchRepository } from './room-match.repository.js';

/** Stores match state and applies moves under the room lock for every game. */
@Module({
    imports: [PrismaModule, RoomsModule],
    providers: [RoomMatchRepository, MatchStateService],
    exports: [MatchStateService],
})
export class MatchStateModule {}
