import { Logger, type OnApplicationBootstrap, type OnModuleDestroy } from '@nestjs/common';
import { minutes, type ThrottlerStorage } from '@nestjs/throttler';

import type { PrismaService } from '../../prisma/prisma.service.js';
import { getErrorTrace } from '../observability/error-details.js';

const CLEANUP_INTERVAL_MS = minutes(1);
const CLEANUP_BATCH_SIZE = 1_000;

type RateLimitRecord = Awaited<ReturnType<ThrottlerStorage['increment']>>;

export class PostgresRateLimitStorage implements ThrottlerStorage, OnApplicationBootstrap, OnModuleDestroy {
    private readonly logger = new Logger(PostgresRateLimitStorage.name);
    private cleanupTimer?: ReturnType<typeof setInterval>;
    private activeCleanup?: Promise<void>;

    constructor(private readonly prisma: PrismaService) {}

    async increment(key: string, windowMs: number, limit: number, blockDurationMs: number): Promise<RateLimitRecord> {
        const [record] = await this.prisma.$queryRaw<RateLimitRecord[]>`
            SELECT total_hits AS "totalHits",
                   reset_seconds AS "timeToExpire",
                   is_blocked AS "isBlocked",
                   retry_seconds AS "timeToBlockExpire"
            FROM increment_rate_limit_bucket(
                ${key}, ${windowMs}::integer, ${limit}::integer, ${blockDurationMs}::integer
            )
        `;

        return record;
    }

    onApplicationBootstrap(): void {
        this.cleanupTimer = setInterval(() => {
            this.activeCleanup ??= this.deleteExpiredBuckets()
                .catch((error: unknown) => this.logger.error('Expired rate-limit bucket cleanup failed.', getErrorTrace(error)))
                .finally(() => {
                    this.activeCleanup = undefined;
                });
        }, CLEANUP_INTERVAL_MS).unref();
    }

    async onModuleDestroy(): Promise<void> {
        clearInterval(this.cleanupTimer);
        await this.activeCleanup;
    }

    private async deleteExpiredBuckets(): Promise<void> {
        let deleted: number;

        do {
            deleted = await this.prisma.$executeRaw`
                DELETE FROM rate_limit_buckets AS bucket
                USING (
                    SELECT key FROM rate_limit_buckets
                    WHERE expires_at <= statement_timestamp()
                    ORDER BY expires_at
                    LIMIT ${CLEANUP_BATCH_SIZE}
                    FOR UPDATE SKIP LOCKED
                ) AS expired
                WHERE bucket.key = expired.key
            `;
        } while (deleted === CLEANUP_BATCH_SIZE);
    }
}
