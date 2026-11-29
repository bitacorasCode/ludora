import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module.js';
import { ClientIpModule } from '../../common/client-ip.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { DefendTheAttackController } from './defend-the-attack.controller.js';
import { DefendTheAttackService } from './defend-the-attack.service.js';
import { DefendTheAttackRepository } from './repositories/defend-the-attack.repository.js';

@Module({
    imports: [AuthModule, ClientIpModule, PrismaModule, RoomsModule],
    controllers: [DefendTheAttackController],
    providers: [DefendTheAttackRepository, DefendTheAttackService],
    exports: [DefendTheAttackService],
})
export class DefendTheAttackModule {}
