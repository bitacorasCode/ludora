import { useTranslations } from 'next-intl';

import { SessionBoundary } from '@/components/auth';
import { PageContainer, PageSection } from '@/components/layout';
import { PageTitle } from '@/components/typography';
import { APP_ROUTES, getRoomInvitationPath } from '@/config/routes';
import { getPathname, Link } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

import type { RoomDetails } from '../../schema';
import { CopyRoomInvite } from './copy-room-invite';
import { RoomMembers } from './room-members';

type RoomPageContentProps = {
  room: RoomDetails;
  roomId: string;
  locale: Locale;
};

export function RoomPageContent({ room, roomId, locale }: RoomPageContentProps) {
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
        <SessionBoundary>
          <RoomMembers key={roomId} roomId={roomId} initialRoster={{ capacity, members }} />
        </SessionBoundary>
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
