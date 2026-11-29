import { vi } from 'vitest';

import { AppService } from './app.service.js';
import { MILLISECONDS_PER_SECOND } from './common/constants/time.js';
import type { PrismaService } from './prisma/prisma.service.js';

const HEALTH_CHECK_CACHE_MS = 5 * MILLISECONDS_PER_SECOND;
const healthy = { status: 'ok', database: 'connected' };

describe('AppService health check', () => {
    const checkConnection = vi.fn<() => Promise<void>>();
    let service: AppService;

    beforeEach(() => {
        vi.useFakeTimers();
        checkConnection.mockReset().mockResolvedValue(undefined);
        service = new AppService({ checkConnection } as unknown as PrismaService);
    });

    afterEach(() => vi.useRealTimers());

    it('reuses one database check for concurrent and repeated requests within the cache window', async () => {
        await expect(Promise.all([service.getHealth(), service.getHealth()])).resolves.toEqual([healthy, healthy]);
        vi.advanceTimersByTime(HEALTH_CHECK_CACHE_MS - 1);
        await expect(service.getHealth()).resolves.toEqual(healthy);

        expect(checkConnection).toHaveBeenCalledOnce();
    });

    it('checks the database again once the cache window ends', async () => {
        await service.getHealth();
        vi.advanceTimersByTime(HEALTH_CHECK_CACHE_MS);
        await service.getHealth();

        expect(checkConnection).toHaveBeenCalledTimes(2);
    });

    it('also reuses a failure so a flood during an outage does not exhaust the pool', async () => {
        const outage = new Error('database unavailable');
        checkConnection.mockRejectedValue(outage);

        await expect(service.getHealth()).rejects.toBe(outage);
        await expect(service.getHealth()).rejects.toBe(outage);
        expect(checkConnection).toHaveBeenCalledOnce();

        checkConnection.mockResolvedValue(undefined);
        vi.advanceTimersByTime(HEALTH_CHECK_CACHE_MS);
        await expect(service.getHealth()).resolves.toEqual(healthy);
    });
});
