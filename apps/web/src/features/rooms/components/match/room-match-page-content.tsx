import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { DefendTheAttackBoard } from '@/features/games/defend-the-attack/components/defend-the-attack-board';

import type { ActiveRoomMatch } from '../../schema';
import { RoomMatchPresence } from './room-match-presence';

export function RoomMatchPageContent({ roomId, room }: { roomId: string; room: ActiveRoomMatch }) {
  const t = useTranslations('Catalog.games.territorial-conquest');

  return (
    <PageContainer className='mt-0 max-w-screen-2xl sm:mt-0 has-[[data-board-expanded]]:h-full has-[[data-board-expanded]]:max-w-none has-[[data-board-expanded]]:px-2'>
      <PageSection className='group gap-4 py-6 sm:py-8 has-[[data-board-expanded]]:h-full has-[[data-board-expanded]]:overflow-auto has-[[data-board-expanded]]:py-2'>
        <RoomMatchPresence roomId={roomId} viewer={room.viewer} />
        <PageTitle className='text-3xl sm:text-4xl group-has-[[data-board-expanded]]:sr-only'>{t('title')}</PageTitle>
        <DefendTheAttackBoard roomId={roomId} room={room} />
      </PageSection>
    </PageContainer>
  );
}
