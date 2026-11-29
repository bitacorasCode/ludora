import { Logger, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

import { PrismaModule } from '../../prisma/prisma.module.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { deleteInactiveSessions } from './delete-inactive-sessions.js';

// Manual or cron entry point; the API also runs AuthSessionCleanupWorker on its own.
const logger = new Logger('AuthSessionCleanup');

@Module({
    imports: [ConfigModule.forRoot({ isGlobal: true }), PrismaModule],
    providers: [AuthSessionRepository],
})
class AuthSessionCleanupModule { }

async function cleanupAuthSessions() {
    const app = await NestFactory.createApplicationContext(AuthSessionCleanupModule, {
        abortOnError: false,
    });

    try {
        const totalDeleted = await deleteInactiveSessions(app.get(AuthSessionRepository));

        logger.log(`Deleted ${totalDeleted} expired or revoked authentication sessions.`);
    } finally {
        await app.close();
    }
}

try {
    await cleanupAuthSessions();
} catch (error) {
    logger.error('Authentication session cleanup failed.', error);
    process.exitCode = 1;
}
