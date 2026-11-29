import { vi } from 'vitest';

import { SESSION_CLEANUP_CONFIG } from '../constants/session.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';
import { deleteInactiveSessions } from './delete-inactive-sessions.js';

describe('deleteInactiveSessions', () => {
    const { batchSize } = SESSION_CLEANUP_CONFIG;
    const cutoff = new Date('2026-11-29T04:00:00.000Z');

    function createRepository(batches: { selectedCount: number; deletedCount: number }[]) {
        const deleteInactiveBatch = vi.fn();
        for (const batch of batches) deleteInactiveBatch.mockResolvedValueOnce(batch);

        return { deleteInactiveBatch } as unknown as AuthSessionRepository & { deleteInactiveBatch: typeof deleteInactiveBatch };
    }

    it('keeps deleting full batches with one cutoff and returns the total', async () => {
        const sessions = createRepository([
            { selectedCount: batchSize, deletedCount: batchSize },
            { selectedCount: batchSize, deletedCount: batchSize - 2 },
            { selectedCount: 3, deletedCount: 3 },
        ]);

        await expect(deleteInactiveSessions(sessions, cutoff)).resolves.toBe(2 * batchSize + 1);
        expect(sessions.deleteInactiveBatch).toHaveBeenCalledTimes(3);
        for (const call of sessions.deleteInactiveBatch.mock.calls) {
            expect(call).toEqual([cutoff, batchSize]);
        }
    });

    it('stops after one query when nothing is inactive', async () => {
        const sessions = createRepository([{ selectedCount: 0, deletedCount: 0 }]);

        await expect(deleteInactiveSessions(sessions, cutoff)).resolves.toBe(0);
        expect(sessions.deleteInactiveBatch).toHaveBeenCalledOnce();
    });
});
