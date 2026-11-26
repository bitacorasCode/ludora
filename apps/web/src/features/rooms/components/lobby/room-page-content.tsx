import { useTranslations } from 'next-intl';

import { SessionBoundary } from '@/components/auth';
import { PageContainer, PageSection } from '@/components/layout';
import type { Locale } from '@/i18n/routing';

import type { RoomDetails } from '../../schema';
import { RoomLobby } from './room-lobby';

type RoomPageContentProps = {
  room: RoomDetails;
  roomId: string;
  locale: Locale;
};

export function RoomPageContent({ room, roomId, locale }: RoomPageContentProps) {
  const t = useTranslations('Rooms');

  return (
    <PageContainer>
      <PageSection aria-label={t('title')}>
        <SessionBoundary>
          <RoomLobby key={roomId} roomId={roomId} initialRoom={room} locale={locale} />
        </SessionBoundary>
      </PageSection>
    </PageContainer>
  );
}
