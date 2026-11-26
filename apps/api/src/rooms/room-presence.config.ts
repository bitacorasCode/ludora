import { minutes } from '@nestjs/throttler';

const ROOM_PRESENCE = {
    connectedWindowMs: minutes(2),
    memberGraceMs: minutes(5),
    idleExpiryMs: minutes(30),
    cleanupIntervalMs: minutes(1),
} as const;

export const ROOM_CLEANUP_INTERVAL_MS = ROOM_PRESENCE.cleanupIntervalMs;

export function getRoomPresenceCutoffs(nowMs = Date.now()) {
    return {
        connectedSince: new Date(nowMs - ROOM_PRESENCE.connectedWindowMs),
        inactiveSince: new Date(nowMs - ROOM_PRESENCE.memberGraceMs),
        idleSince: new Date(nowMs - ROOM_PRESENCE.idleExpiryMs),
    };
}
