import { getTranslations } from 'next-intl/server';

import { SessionBoundary } from '@/components/auth';
import { PageContainer, PageSection } from '@/components/layout';
import { BodyText, PageTitle } from '@/components/typography';
import { Button } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { hasSessionCookie } from '@/lib/session';

import { RoomJoinActions } from './room-join-actions';

export async function RoomInvitation({ locale, inviteCode }: { locale: string; inviteCode: string }) {
  const [t, canUseAccount] = await Promise.all([
    getTranslations({ locale, namespace: 'Rooms' }),
    hasSessionCookie(),
  ]);

  return (
    <PageContainer>
      <PageSection>
        <PageTitle>{t('invite.title')}</PageTitle>
        <BodyText>{t(canUseAccount ? 'invite.accountDescription' : 'invite.description')}</BodyText>
        <SessionBoundary>
          <RoomJoinActions inviteCode={inviteCode} canUseAccount={canUseAccount} />
        </SessionBoundary>
        <Button asChild variant='link' className='min-h-11 self-start px-0'>
          <Link href={APP_ROUTES.games}>{t('backToGames')}</Link>
        </Button>
      </PageSection>
    </PageContainer>
  );
}
