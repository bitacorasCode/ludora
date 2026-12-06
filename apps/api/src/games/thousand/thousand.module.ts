import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module.js';
import { ClientIpModule } from '../../common/client-ip.module.js';
import { MatchStateModule } from '../shared/match-state.module.js';
import { ThousandController } from './thousand.controller.js';
import { ThousandService } from './thousand.service.js';

@Module({
    imports: [AuthModule, ClientIpModule, MatchStateModule],
    controllers: [ThousandController],
    providers: [ThousandService],
    exports: [ThousandService],
})
export class ThousandModule {}
