import { SESSION_CLEANUP_CONFIG } from '../constants/session.js';
import type { AuthSessionRepository } from '../repositories/auth-session.repository.js';

/**
 * Deletes sessions whose idle or absolute deadline has passed, or whose revocation
 * took effect, in batches. PostgreSQL cascades the deletion to their refresh tokens.
 * Concurrent runs are safe: each batch rechecks the deadlines before deleting.
 */
export async function deleteInactiveSessions(
    sessions: AuthSessionRepository,
    cutoff = new Date(),
): Promise<number> {
    const { batchSize } = SESSION_CLEANUP_CONFIG;
    let totalDeleted = 0;
    let candidatesSelected: number;

    do {
        const { selectedCount, deletedCount } = await sessions.deleteInactiveBatch(cutoff, batchSize);

        candidatesSelected = selectedCount;
        totalDeleted += deletedCount;
    } while (candidatesSelected === batchSize);

    return totalDeleted;
}
