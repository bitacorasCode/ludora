import { ROOM_CLOSE_REASON, ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException } from '@nestjs/common';

import type { Room } from '../generated/prisma/client.js';

export function getRoomClosure(
    room: Pick<Room, 'closedAt' | 'closeReason' | 'lastActiveAt'>,
    idleSince: Date | null,
) {
    if (room.closedAt) return room.closeReason === ROOM_CLOSE_REASON.inactive
        ? ROOM_CLOSE_REASON.inactive
        : ROOM_CLOSE_REASON.hostUnavailable;

    return idleSince && room.lastActiveAt <= idleSince ? ROOM_CLOSE_REASON.inactive : null;
}

export function assertLobbyOpen(activeMatchId: string | null) {
    if (activeMatchId) {
        throw new ConflictException('A match is already in progress in this room.', {
            errorCode: ROOM_ERROR_CODES.matchInProgress,
        });
    }
}
