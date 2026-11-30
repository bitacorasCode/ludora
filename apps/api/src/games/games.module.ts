import { Module } from '@nestjs/common';

import { AuthModule } from '../auth/auth.module.js';
import { ClientIpModule } from '../common/client-ip.module.js';
import { RoomsModule } from '../rooms/rooms.module.js';
import { DefendTheAttackModule } from './defend-the-attack/defend-the-attack.module.js';
import { RoomMatchesController } from './room-matches.controller.js';
import { RoomMatchesService } from './room-matches.service.js';
import { ThousandModule } from './thousand/thousand.module.js';

@Module({
    imports: [AuthModule, ClientIpModule, RoomsModule, DefendTheAttackModule, ThousandModule],
    controllers: [RoomMatchesController],
    providers: [RoomMatchesService],
})
export class GamesModule {}
