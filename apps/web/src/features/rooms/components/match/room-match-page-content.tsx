import { DEFEND_THE_ATTACK_GAME_ID, THOUSAND_GAME_ID } from '@ludora/contracts/games';

import { PageContainer, PageSection } from '@/components/layout';
import { DefendTheAttackBoard } from '@/features/games/defend-the-attack/components/defend-the-attack-board';
import { ThousandMatch } from '@/features/games/thousand/components/thousand-match';

import type { ActiveRoomMatch } from '../../schema';
import { RoomMatchPresence } from './room-match-presence';

/** Keeps the seat alive and shows the active game, which renders its own title. */
export function RoomMatchPageContent({ roomId, room }: { roomId: string; room: ActiveRoomMatch }) {
  const { match } = room;

  return (
    <PageContainer className='mt-0 max-w-screen-2xl sm:mt-0'>
      <PageSection className='group gap-4 py-6 sm:py-8'>
        <RoomMatchPresence roomId={roomId} viewer={room.viewer} />
        {match.gameId === DEFEND_THE_ATTACK_GAME_ID && <DefendTheAttackBoard roomId={roomId} room={{ ...room, match }} />}
        {match.gameId === THOUSAND_GAME_ID && <ThousandMatch key={room.activeMatchId} roomId={roomId} room={{ ...room, match }} />}
      </PageSection>
    </PageContainer>
  );
}
