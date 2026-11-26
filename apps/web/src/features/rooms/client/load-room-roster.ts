import { createAppRouteResultSchema, readAppRoute } from '@/lib/api/read-app-route';

import { roomDetailsSchema } from '../schema';

const roomRosterResultSchema = createAppRouteResultSchema(roomDetailsSchema);

export function loadRoomRoster(roomId: string, signal: AbortSignal) {
    return readAppRoute(`/api/rooms/${roomId}/members`, roomRosterResultSchema, signal);
}
