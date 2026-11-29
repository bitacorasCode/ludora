import { Injectable, Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';

import { getErrorTrace } from '../../common/observability/error-details.js';
import { SESSION_CLEANUP_CONFIG } from '../constants/session.js';
import { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { deleteInactiveSessions } from './delete-inactive-sessions.js';

/** Removes expired and revoked sessions in the API process, without a separate cron service. */
@Injectable()
export class AuthSessionCleanupWorker implements OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(AuthSessionCleanupWorker.name);
    private cleanupTimer?: ReturnType<typeof setInterval>;
    private activeCleanup?: Promise<void>;

    constructor(private readonly sessions: AuthSessionRepository) {}

    onApplicationBootstrap(): void {
        this.runCleanup();
        this.cleanupTimer = setInterval(() => this.runCleanup(), SESSION_CLEANUP_CONFIG.intervalMs).unref();
    }

    async onModuleDestroy(): Promise<void> {
        clearInterval(this.cleanupTimer);
        await this.activeCleanup;
    }

    private runCleanup(): void {
        this.activeCleanup ??= deleteInactiveSessions(this.sessions)
            .then((deleted) => {
                if (deleted > 0) this.logger.log(`Deleted ${deleted} expired or revoked authentication sessions.`);
            })
            .catch((error: unknown) => this.logger.error('Authentication session cleanup failed.', getErrorTrace(error)))
            .finally(() => { this.activeCleanup = undefined; });
    }
}
