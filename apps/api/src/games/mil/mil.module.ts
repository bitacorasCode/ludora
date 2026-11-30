import { Module } from '@nestjs/common';

import { AuthModule } from '../../auth/auth.module.js';
import { ClientIpModule } from '../../common/client-ip.module.js';
import { PrismaModule } from '../../prisma/prisma.module.js';
import { RoomsModule } from '../../rooms/rooms.module.js';
import { MilController } from './mil.controller.js';
import { MilService } from './mil.service.js';
import { MilRepository } from './repositories/mil.repository.js';

@Module({
    imports: [AuthModule, ClientIpModule, PrismaModule, RoomsModule],
    controllers: [MilController],
    providers: [MilRepository, MilService],
    exports: [MilService],
})
export class MilModule {}
