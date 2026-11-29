import type { ActiveRoomMatch } from '@/features/rooms/schema';

import artwork from '../board-artwork.json';
import { BoardLegend } from './board-legend';
import { DefendTheAttackMatch } from './match/defend-the-attack-match';

export function DefendTheAttackBoard({ roomId, room }: { roomId: string; room: ActiveRoomMatch }) {
  return (
    <DefendTheAttackMatch key={room.activeMatchId} roomId={roomId} room={room} artwork={artwork} legend={<BoardLegend />} />
  );
}
