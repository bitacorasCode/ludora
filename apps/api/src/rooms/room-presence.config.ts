import { minutes } from '@nestjs/throttler';

const ROOM_PRESENCE = {
    connectedWindowMs: minutes(2),
    memberGraceMs: minutes(5),
    idleExpiryMs: minutes(30),
    cleanupIntervalMs: minutes(1),
    closedRetentionMs: minutes(60 * 24 * 7),
} as const;

export const ROOM_CLEANUP_INTERVAL_MS = ROOM_PRESENCE.cleanupIntervalMs;

export function getRoomPresenceCutoffs(nowMs = Date.now()) {
    const idleExpirationEnabled = process.env.ROOM_IDLE_EXPIRATION_ENABLED === undefined
        ? process.env.NODE_ENV !== 'development'
        : process.env.ROOM_IDLE_EXPIRATION_ENABLED === 'true';

    return {
        connectedSince: new Date(nowMs - ROOM_PRESENCE.connectedWindowMs),
        inactiveSince: new Date(nowMs - ROOM_PRESENCE.memberGraceMs),
        idleSince: idleExpirationEnabled ? new Date(nowMs - ROOM_PRESENCE.idleExpiryMs) : null,
        closedBefore: new Date(nowMs - ROOM_PRESENCE.closedRetentionMs),
    };
}
