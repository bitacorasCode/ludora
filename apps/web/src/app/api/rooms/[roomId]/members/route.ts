import { roomIdSchema } from '@/features/rooms/schema';
import { getRoom } from '@/features/rooms/server/rooms-api';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES, HTTP_STATUS } from '@/lib/api';
import { privateRouteResponse } from '@/lib/api/private-route-response';

export async function GET(request: Request, { params }: RouteContext<'/api/rooms/[roomId]/members'>) {
    const { roomId } = await params;
    const id = roomIdSchema.safeParse(roomId);

    if (!id.success) {
        return privateRouteResponse({
            status: OPERATION_STATUS.error,
            error: { errorCode: API_ERROR_CODES.invalidRequest, statusCode: HTTP_STATUS.badRequest },
        });
    }

    return privateRouteResponse(await getRoom(id.data, { signal: request.signal }));
}
