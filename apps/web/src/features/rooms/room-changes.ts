import type { RoomDetails } from './schema';

/** Every move raises the match revision, so the revision stands in for comparing the whole match state. */
export function isSameRoomDetails(current: RoomDetails, next: RoomDetails) {
  const { match: currentMatch, ...currentRoom } = current;
  const { match: nextMatch, ...nextRoom } = next;

  return currentMatch?.gameId === nextMatch?.gameId
    && currentMatch?.state.revision === nextMatch?.state.revision
    && JSON.stringify(currentRoom) === JSON.stringify(nextRoom);
}
