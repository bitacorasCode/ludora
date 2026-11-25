import { readAppRoute } from '@/lib/api/read-app-route';

import { profileLoadResultSchema } from '../schema';

const PROFILE_READ_ROUTE = '/api/profile';

export function loadProfile(signal?: AbortSignal) {
    return readAppRoute(PROFILE_READ_ROUTE, profileLoadResultSchema, signal);
}
