'use client';

import { useRoomPresence } from '../../hooks/use-room-presence';
import type { RoomViewer } from '../../schema';

export function RoomMatchPresence({ roomId, viewer }: { roomId: string; viewer: RoomViewer }) {
  useRoomPresence(roomId, viewer);

  return null;
}
