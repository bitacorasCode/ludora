import { SetMetadata } from '@nestjs/common';

export const ALLOW_DIRECT_ACCESS_KEY = 'allowDirectAccess';

/**
 * Exempts a route from the global InternalRequestGuard so callers other than the
 * Next server, such as the platform health check, can reach it.
 */
export const AllowDirectAccess = () => SetMetadata(ALLOW_DIRECT_ACCESS_KEY, true);
