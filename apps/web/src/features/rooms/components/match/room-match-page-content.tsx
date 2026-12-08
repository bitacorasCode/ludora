import { DEFEND_THE_ATTACK_GAME_ID, THOUSAND_GAME_ID } from '@ludora/contracts/games';

import { PageContainer, PageSection } from '@/components/layout';
import { DefendTheAttackMatch } from '@/features/games/defend-the-attack/components/defend-the-attack-match';
import { ThousandMatch } from '@/features/games/thousand/components/thousand-match';
import { cn } from '@/lib/utils';

import type { ActiveRoomMatch } from '../../schema';
import { RoomMatchPresence } from './room-match-presence';

/** Keeps the seat alive and shows the active game, which renders its own title. */
export function RoomMatchPageContent({ roomId, room }: { roomId: string; room: ActiveRoomMatch }) {
  const { match } = room;

  return (
    <PageContainer className='mt-0 max-w-screen-2xl sm:mt-0'>
      <PageSection className={cn('group gap-4', match.gameId === DEFEND_THE_ATTACK_GAME_ID ? 'py-0 sm:py-0' : 'py-6 sm:py-8')}>
        <RoomMatchPresence roomId={roomId} viewer={room.viewer} />
        {match.gameId === DEFEND_THE_ATTACK_GAME_ID && <DefendTheAttackMatch key={room.activeMatchId} roomId={roomId} room={{ ...room, match }} />}
        {match.gameId === THOUSAND_GAME_ID && <ThousandMatch key={room.activeMatchId} roomId={roomId} room={{ ...room, match }} />}
      </PageSection>
    </PageContainer>
  );
}
