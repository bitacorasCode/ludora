import { Logger } from '@nestjs/common';
import { vi } from 'vitest';

import { SESSION_CLEANUP_CONFIG } from '../constants/session.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { AuthSessionCleanupWorker } from './auth-session-cleanup.worker.js';

describe('AuthSessionCleanupWorker', () => {
    const deleteInactiveBatch = vi.fn();
    let worker: AuthSessionCleanupWorker;

    beforeEach(() => {
        vi.useFakeTimers();
        deleteInactiveBatch.mockReset().mockResolvedValue({ selectedCount: 0, deletedCount: 0 });
        vi.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
        vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        worker = new AuthSessionCleanupWorker({ deleteInactiveBatch } as unknown as AuthSessionRepository);
    });

    afterEach(async () => {
        await worker.onModuleDestroy();
        vi.useRealTimers();
        vi.restoreAllMocks();
    });

    it('cleans up at startup and again on every interval', async () => {
        worker.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(0);
        expect(deleteInactiveBatch).toHaveBeenCalledOnce();

        await vi.advanceTimersByTimeAsync(SESSION_CLEANUP_CONFIG.intervalMs);
        expect(deleteInactiveBatch).toHaveBeenCalledTimes(2);
    });

    it('logs the deleted count only when sessions were removed', async () => {
        deleteInactiveBatch.mockResolvedValueOnce({ selectedCount: 4, deletedCount: 4 });
        worker.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(0);
        expect(Logger.prototype.log).toHaveBeenCalledExactlyOnceWith(
            'Deleted 4 expired or revoked authentication sessions.',
        );

        await vi.advanceTimersByTimeAsync(SESSION_CLEANUP_CONFIG.intervalMs);
        expect(Logger.prototype.log).toHaveBeenCalledOnce();
    });

    it('does not start an overlapping run while the previous one is still working', async () => {
        let finish!: (value: { selectedCount: number; deletedCount: number }) => void;
        deleteInactiveBatch.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));

        worker.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(SESSION_CLEANUP_CONFIG.intervalMs);
        expect(deleteInactiveBatch).toHaveBeenCalledOnce();

        finish({ selectedCount: 0, deletedCount: 0 });
        await vi.advanceTimersByTimeAsync(SESSION_CLEANUP_CONFIG.intervalMs);
        expect(deleteInactiveBatch).toHaveBeenCalledTimes(2);
    });

    it('logs a failure and keeps running on the next interval', async () => {
        deleteInactiveBatch.mockRejectedValueOnce(new Error('database unavailable'));
        worker.onApplicationBootstrap();
        await vi.advanceTimersByTimeAsync(0);

        expect(Logger.prototype.error).toHaveBeenCalledExactlyOnceWith(
            'Authentication session cleanup failed.',
            expect.stringContaining('database unavailable'),
        );

        await vi.advanceTimersByTimeAsync(SESSION_CLEANUP_CONFIG.intervalMs);
        expect(deleteInactiveBatch).toHaveBeenCalledTimes(2);
    });
});
