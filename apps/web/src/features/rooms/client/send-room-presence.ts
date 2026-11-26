import { createAppRouteResultSchema, postAppRoute } from '@/lib/api/read-app-route';

import { roomMutationSchema, type RoomViewer } from '../schema';

const roomPresenceResultSchema = createAppRouteResultSchema(roomMutationSchema);

export function sendRoomPresence(roomId: string, viewer: RoomViewer, signal: AbortSignal) {
    return postAppRoute(`/api/rooms/${roomId}/presence`, roomPresenceResultSchema, viewer, signal);
}
