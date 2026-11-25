import { createAppRouteResultSchema, readAppRoute } from '@/lib/api/read-app-route';

import { roomRosterSchema } from '../schema';

const roomRosterResultSchema = createAppRouteResultSchema(roomRosterSchema);

export function loadRoomRoster(roomId: string, signal: AbortSignal) {
    return readAppRoute(`/api/rooms/${roomId}/members`, roomRosterResultSchema, signal);
}
