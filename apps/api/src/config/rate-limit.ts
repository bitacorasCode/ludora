import { hours, minutes, type ThrottlerOptions } from '@nestjs/throttler';

const DEFAULT_RATE_LIMIT_WINDOW_MS = minutes(1);
const DEFAULT_RATE_LIMIT_REQUESTS = 60;
const DEFAULT_RATE_LIMIT_BLOCK_MS = minutes(1);

export const RATE_LIMIT_THROTTLER_NAMES = {
    default: 'default',
    guestNetwork: 'guestNetwork',
    account: 'account',
} as const;

/** Counts per account, room guest or client IP, depending on what the request identifies. */
export const RATE_LIMIT_CONFIG = {
    name: RATE_LIMIT_THROTTLER_NAMES.default,
    ttl: DEFAULT_RATE_LIMIT_WINDOW_MS,
    limit: DEFAULT_RATE_LIMIT_REQUESTS,
    blockDuration: DEFAULT_RATE_LIMIT_BLOCK_MS,
} satisfies ThrottlerOptions;

/**
 * Per-IP ceiling for room guest requests. Guest credentials are client-supplied,
 * so rotating them would otherwise escape the per-guest budget. Sized for a full
 * room of guests on one network, each with two tabs polling during match opening.
 */
export const GUEST_NETWORK_RATE_LIMIT_CONFIG = {
    name: RATE_LIMIT_THROTTLER_NAMES.guestNetwork,
    ttl: minutes(1),
    limit: 480,
    blockDuration: minutes(1),
} satisfies ThrottlerOptions;

/**
 * Per-account ceiling for credential attempts on routes marked with AccountRateLimit,
 * on top of the per-IP limit. It stops distributed guessing against one email. It
 * is generous and blocks briefly, so a stranger cannot keep someone locked out.
 */
export const ACCOUNT_RATE_LIMIT_CONFIG = {
    name: RATE_LIMIT_THROTTLER_NAMES.account,
    ttl: hours(1),
    limit: 30,
    blockDuration: minutes(15),
} satisfies ThrottlerOptions;

export const ROOM_RATE_LIMIT_CONFIG = {
    /** Roster and presence polling from up to four tabs of one player during match opening. */
    polling: {
        limit: 120,
        ttl: minutes(1),
        blockDuration: minutes(1),
    },
} as const satisfies Record<string, ThrottlerOptions>;


export const AUTH_RATE_LIMIT_CONFIG = {
    changePassword: {
        limit: 5,
        ttl: minutes(15),
        blockDuration: minutes(15),
    },
    forgotPassword: {
        limit: 5,
        ttl: minutes(15),
        blockDuration: minutes(15),
    },
    login: {
        limit: 10,
        ttl: minutes(1),
        blockDuration: minutes(1),
    },
    register: {
        limit: 5,
        ttl: minutes(15),
        blockDuration: minutes(15),
    },
    resetPassword: {
        limit: 5,
        ttl: minutes(15),
        blockDuration: minutes(15),
    },
    verifyEmail: {
        limit: 10,
        ttl: minutes(1),
        blockDuration: minutes(1),
    },
    resendVerification: {
        limit: 5,
        ttl: minutes(15),
        blockDuration: minutes(15),
    },
} as const satisfies Record<string, ThrottlerOptions>;
