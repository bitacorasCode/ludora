import { MILLISECONDS_PER_SECOND, SECONDS_PER_DAY, SECONDS_PER_HOUR } from '../../common/constants/time.js';

export const SESSION_CONFIG = {
    idleTimeoutSeconds: 7 * SECONDS_PER_DAY,
    absoluteTimeoutSeconds: 30 * SECONDS_PER_DAY,
    refreshReuseGraceSeconds: 5,
} as const;

export const SESSION_CLEANUP_CONFIG = {
    // Runs at startup and on this interval. Free Render instances sleep when idle,
    // so the startup run also covers each wake-up.
    intervalMs: 6 * SECONDS_PER_HOUR * MILLISECONDS_PER_SECOND,
    batchSize: 500,
} as const;
