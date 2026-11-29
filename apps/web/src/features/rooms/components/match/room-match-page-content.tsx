import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { DefendTheAttackBoard } from '@/features/games/defend-the-attack/components/defend-the-attack-board';

import type { RoomViewer } from '../../schema';
import { RoomMatchPresence } from './room-match-presence';

export function RoomMatchPageContent({ roomId, viewer }: { roomId: string; viewer: RoomViewer }) {
  const t = useTranslations('Catalog.games.territorial-conquest');

  return (
    <PageContainer className='mt-0 max-w-screen-2xl sm:mt-0'>
      <PageSection className='gap-4 py-6 sm:py-8'>
        <RoomMatchPresence roomId={roomId} viewer={viewer} />
        <PageTitle className='text-3xl sm:text-4xl'>{t('title')}</PageTitle>
        <DefendTheAttackBoard />
      </PageSection>
    </PageContainer>
  );
}
