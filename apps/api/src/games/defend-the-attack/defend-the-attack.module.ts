import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module.js';
import { ClientIpModule } from '../../common/client-ip.module.js';
import { MatchStateModule } from '../shared/match-state.module.js';
import { DefendTheAttackController } from './defend-the-attack.controller.js';
import { DefendTheAttackService } from './defend-the-attack.service.js';

@Module({
    imports: [AuthModule, ClientIpModule, MatchStateModule],
    controllers: [DefendTheAttackController],
    providers: [DefendTheAttackService],
    exports: [DefendTheAttackService],
})
export class DefendTheAttackModule {}
