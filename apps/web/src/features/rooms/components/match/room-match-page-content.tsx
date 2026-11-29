import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { DefendTheAttackBoard } from '@/features/games/defend-the-attack/components/defend-the-attack-board';

import type { ActiveRoomMatch } from '../../schema';
import { RoomMatchPresence } from './room-match-presence';

export function RoomMatchPageContent({ roomId, room }: { roomId: string; room: ActiveRoomMatch }) {
  const t = useTranslations('Catalog.games.territorial-conquest');

  return (
    <PageContainer className='mt-0 max-w-screen-2xl sm:mt-0'>
      <PageSection className='group gap-4 py-6 sm:py-8'>
        <RoomMatchPresence roomId={roomId} viewer={room.viewer} />
        <PageTitle className='text-3xl sm:text-4xl group-has-[[data-board-expanded]]:sr-only'>{t('title')}</PageTitle>
        <DefendTheAttackBoard roomId={roomId} room={room} />
      </PageSection>
    </PageContainer>
  );
}
