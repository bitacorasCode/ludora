import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { Skeleton } from '@/components/ui';

export function RoomLoading() {
  const t = useTranslations('Rooms');

  return (
    <PageContainer>
      <PageSection aria-busy='true'>
        <PageTitle>{t('title')}</PageTitle>
        <Skeleton aria-hidden='true' className='h-32 w-full' />
        <span className='sr-only' role='status'>{t('loading')}</span>
      </PageSection>
    </PageContainer>
  );
}
