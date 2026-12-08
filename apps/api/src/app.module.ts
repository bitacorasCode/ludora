import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ClientIpModule } from './common/client-ip.module.js';
import { InternalRequestGuard } from './common/guards/index.js';
import { PostgresRateLimitStorage } from './common/services/postgres-rate-limit.storage.js';
import { validateEnvironment } from './config/environment.js';
import {
    ACCOUNT_RATE_LIMIT_CONFIG,
    GUEST_NETWORK_RATE_LIMIT_CONFIG,
    RATE_LIMIT_CONFIG,
} from './config/rate-limit.js';
import { EventsModule } from './events/events.module.js';
import { GamesModule } from './games/games.module.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { PrismaService } from './prisma/prisma.service.js';
import { ProfileModule } from './profile/profile.module.js';
import { RoomsModule } from './rooms/rooms.module.js';

@Module({
    imports: [
        ConfigModule.forRoot({
            isGlobal: true,
            validate: validateEnvironment,
        }),
        ClientIpModule,
        PrismaModule,
        ThrottlerModule.forRootAsync({
            imports: [PrismaModule],
            inject: [PrismaService],
            useFactory: (prisma: PrismaService) => ({
                throttlers: [RATE_LIMIT_CONFIG, GUEST_NETWORK_RATE_LIMIT_CONFIG, ACCOUNT_RATE_LIMIT_CONFIG],
                storage: new PostgresRateLimitStorage(prisma),
            }),
        }),
        AuthModule,
        ProfileModule,
        RoomsModule,
        GamesModule,
        EventsModule,
    ],
    controllers: [AppController],
    providers: [
        AppService,
        { provide: APP_GUARD, useClass: InternalRequestGuard },
    ],
})
export class AppModule { }
