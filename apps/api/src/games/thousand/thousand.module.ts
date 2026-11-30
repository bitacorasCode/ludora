import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module.js';
import { ClientIpModule } from '../../common/client-ip.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { ThousandRepository } from './repositories/thousand.repository.js';
import { ThousandController } from './thousand.controller.js';
import { ThousandService } from './thousand.service.js';

@Module({
    imports: [AuthModule, ClientIpModule, PrismaModule, RoomsModule],
    controllers: [ThousandController],
    providers: [ThousandRepository, ThousandService],
    exports: [ThousandService],
})
export class ThousandModule {}
