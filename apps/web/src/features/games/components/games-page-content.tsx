import { GAME_DEFINITIONS } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';
import { Suspense } from 'react';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { Skeleton } from '@/components/ui';
import { ActiveRooms } from '@/features/rooms/components/active-rooms';
import { CreateRoomEntry } from '@/features/rooms/components/create-room-entry';

import { GameSummaryCard } from './game-summary-card';

export function GamesPageContent() {
  const t = useTranslations('Catalog');

  return (
    <PageContainer>
      <PageSection aria-label={t('title')}>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <PageTitle>{t('title')}</PageTitle>
          <Suspense fallback={<Skeleton className='h-11 w-48' />}>
            <CreateRoomEntry />
          </Suspense>
        </div>
        <Suspense>
          <ActiveRooms />
        </Suspense>
        <ul role='list' className='grid gap-4 sm:grid-cols-2 lg:grid-cols-3'>
          {GAME_DEFINITIONS.map((game) => (
            <li key={game.id}>
              <GameSummaryCard
                game={game}
                footer={<p className='text-sm text-muted-foreground'>{t('inDevelopment')}</p>}
              />
            </li>
          ))}
        </ul>
      </PageSection>
    </PageContainer>
  );
}
