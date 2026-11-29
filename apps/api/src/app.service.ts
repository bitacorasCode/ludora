import { Injectable } from '@nestjs/common';

import { MILLISECONDS_PER_SECOND } from './common/constants/time.js';
import { PrismaService } from './prisma/prisma.service.js';

// Bounds database work from health check floods; outcomes, including failures, are reused.
const HEALTH_CHECK_CACHE_MS = 5 * MILLISECONDS_PER_SECOND;

type HealthStatus = {
    status: 'ok';
    database: 'connected';
};

@Injectable()
export class AppService {
    private cachedHealth?: { expiresAtMs: number; result: Promise<HealthStatus> };

    constructor(private readonly prisma: PrismaService) { }

    getHealth(): Promise<HealthStatus> {
        const nowMs = Date.now();

        if (!this.cachedHealth || this.cachedHealth.expiresAtMs <= nowMs) {
            this.cachedHealth = {
                expiresAtMs: nowMs + HEALTH_CHECK_CACHE_MS,
                result: this.checkHealth(),
            };
        }

        return this.cachedHealth.result;
    }

    private async checkHealth(): Promise<HealthStatus> {
        await this.prisma.checkConnection();

        return {
            status: 'ok',
            database: 'connected',
        };
    }
}
