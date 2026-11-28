import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { ConflictException } from '@nestjs/common';

export function assertLobbyOpen(activeMatchId: string | null) {
    if (activeMatchId) {
        throw new ConflictException('A match is already in progress in this room.', {
            errorCode: ROOM_ERROR_CODES.matchInProgress,
        });
    }
}
