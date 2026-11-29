import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { PostgresRateLimitStorage } from './common/services/postgres-rate-limit.storage.js';
import { validateEnvironment } from './config/environment.js';
import { RATE_LIMIT_CONFIG } from './config/rate-limit.js';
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
        PrismaModule,
        ThrottlerModule.forRootAsync({
            imports: [PrismaModule],
            inject: [PrismaService],
            useFactory: (prisma: PrismaService) => ({
                throttlers: [RATE_LIMIT_CONFIG],
                storage: new PostgresRateLimitStorage(prisma),
            }),
        }),
        AuthModule,
        ProfileModule,
        RoomsModule,
    ],
    controllers: [AppController],
    providers: [AppService],
})
export class AppModule { }
