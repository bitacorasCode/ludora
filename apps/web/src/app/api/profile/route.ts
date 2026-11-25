import { profileApi } from '@/features/profile/server/profile-api';
import { privateRouteResponse } from '@/lib/api/private-route-response';

export async function GET(request: Request) {
    const result = await profileApi.get({
        signal: request.signal,
    });

    return privateRouteResponse(result);
}
