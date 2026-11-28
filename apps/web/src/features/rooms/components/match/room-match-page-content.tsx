'use client';

import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';

import { useRoomPresence } from '../../hooks/use-room-presence';
import type { RoomViewer } from '../../schema';

export function RoomMatchPageContent({ roomId, viewer }: { roomId: string; viewer: RoomViewer }) {
  const t = useTranslations('Rooms.match');
  useRoomPresence(roomId, viewer);

  return (
    <PageContainer>
      <PageSection>
        <PageTitle>{t('inDevelopment')}</PageTitle>
      </PageSection>
    </PageContainer>
  );
}
