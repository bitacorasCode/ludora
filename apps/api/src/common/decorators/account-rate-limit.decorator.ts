import { SetMetadata } from '@nestjs/common';

export const ACCOUNT_RATE_LIMIT_KEY = 'accountRateLimit';

/**
 * Adds the per-account rate limit, keyed by the normalized `email` in the request
 * body, to a route already guarded by RateLimitGuard.
 */
export const AccountRateLimit = () => SetMetadata(ACCOUNT_RATE_LIMIT_KEY, true);
