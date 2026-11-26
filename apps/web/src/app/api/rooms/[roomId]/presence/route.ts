import { roomIdSchema, roomViewerSchema } from '@/features/rooms/schema';
import { recordRoomPresence } from '@/features/rooms/server/rooms-api';
import { OPERATION_STATUS } from '@/lib/actions';
import { API_ERROR_CODES, HTTP_STATUS } from '@/lib/api';
import { privateRouteResponse } from '@/lib/api/private-route-response';

export async function POST(request: Request, { params }: RouteContext<'/api/rooms/[roomId]/presence'>) {
    const { roomId } = await params;
    const id = roomIdSchema.safeParse(roomId);
    const viewer = roomViewerSchema.safeParse(await request.json().catch(() => null));

    if (!id.success || !viewer.success) {
        return privateRouteResponse({
            status: OPERATION_STATUS.error,
            error: { errorCode: API_ERROR_CODES.invalidRequest, statusCode: HTTP_STATUS.badRequest },
        });
    }

    return privateRouteResponse(await recordRoomPresence(id.data, viewer.data, request.signal));
}
