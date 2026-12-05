import artwork from '../board-artwork.json';
import type { DefendTheAttackRoom } from '../types';
import { DefendTheAttackMatch } from './match/defend-the-attack-match';

export function DefendTheAttackBoard({ roomId, room }: { roomId: string; room: DefendTheAttackRoom }) {
  return (
    <DefendTheAttackMatch key={room.activeMatchId} roomId={roomId} room={room} artwork={artwork} />
  );
}
