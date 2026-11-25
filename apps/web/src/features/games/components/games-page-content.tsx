import { useTranslations } from 'next-intl';
import { Suspense } from 'react';

import { EmptyState } from '@/components/feedback';
import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { Button, Skeleton } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { CreateRoomEntry } from '@/features/rooms/components/create-room-entry';
import { Link } from '@/i18n/navigation';

export function GamesPageContent() {
  const t = useTranslations('Catalog');
  const common = useTranslations('Common');

  return (
    <PageContainer>
      <PageSection aria-label={t('title')}>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between'>
          <PageTitle>{t('title')}</PageTitle>
          <Suspense fallback={<Skeleton className='h-11 w-48' />}>
            <CreateRoomEntry />
          </Suspense>
        </div>
        <EmptyState
          title={t('empty.title')}
          description={t('empty.description')}
          action={
            <Button asChild variant='link' className='h-11 underline'>
              <Link href={APP_ROUTES.home}>{common('actions.backHome')}</Link>
            </Button>
          }
        />
      </PageSection>
    </PageContainer>
  );
}
