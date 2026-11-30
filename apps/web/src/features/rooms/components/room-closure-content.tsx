import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { BodyText, PageTitle } from '@/components/typography';
import { Button } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';

type RoomClosureContentProps = {
  kind: 'inactiveMatch' | 'inactiveRoom' | 'matchFinished' | 'roomClosed';
};

export function RoomClosureContent({ kind }: RoomClosureContentProps) {
  const t = useTranslations('Rooms');

  return (
    <PageContainer className='max-w-lg'>
      <PageSection className='items-center gap-4 text-center'>
        <PageTitle>{t(`closure.${kind}.title`)}</PageTitle>
        <BodyText>{t(`closure.${kind}.description`)}</BodyText>
        <Button asChild><Link href={APP_ROUTES.games}>{t('backToGames')}</Link></Button>
      </PageSection>
    </PageContainer>
  );
}
