import { getTranslations } from 'next-intl/server';

import { SessionBoundary } from '@/components/auth';
import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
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
        <SessionBoundary>
          <RoomJoinActions key={inviteCode} inviteCode={inviteCode} canUseAccount={canUseAccount} />
        </SessionBoundary>
      </PageSection>
    </PageContainer>
  );
}
