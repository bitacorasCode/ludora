import { useTranslations } from 'next-intl';

import { PageContainer, PageSection } from '@/components/layout';
import { BodyText, PageTitle, SectionTitle } from '@/components/typography';
import { Card, CardContent, CardHeader } from '@/components/ui';
import { APP_ROUTES, getRoomInvitationPath } from '@/config/routes';
import { getPathname, Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

import type { RoomDetails } from '../schema';
import { CopyRoomInvite } from './copy-room-invite';

export function RoomPageContent({ room, locale }: { room: RoomDetails; locale: Locale }) {
  const t = useTranslations('Rooms');
  const { capacity, inviteCode, members } = room;
  const invitationPath = inviteCode
    ? getPathname({ href: getRoomInvitationPath(inviteCode), locale })
    : null;

  return (
    <PageContainer>
      <PageSection aria-label={t('title')}>
        <div className='flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'>
          <PageTitle>{t('title')}</PageTitle>
          {invitationPath && <CopyRoomInvite invitationPath={invitationPath} />}
        </div>
        <Card>
          <CardHeader className='flex flex-wrap items-baseline justify-between gap-x-4'>
            <SectionTitle>{t('members.title')}</SectionTitle>
            <BodyText className='tabular-nums'>
              {t('members.count', { occupied: members.length, capacity })}
            </BodyText>
          </CardHeader>
          <CardContent>
            <ul className='divide-y divide-border'>
              {members.map((member) => (
                <li
                  key={member.id}
                  className='flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3 first:pt-0 last:pb-0'
                >
                  <span className='min-w-0 wrap-break-word font-medium'>
                    {member.name ?? t('members.guest')}
                  </span>
                  {member.isHost && <span className='text-muted-foreground'>{t('members.host')}</span>}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
        <Link
          href={APP_ROUTES.games}
          className='self-start text-sm font-medium text-primary underline underline-offset-4'
        >
          {t('backToGames')}
        </Link>
      </PageSection>
    </PageContainer>
  );
}
