import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';
import { APP_ROUTES, getRoomInvitationPath } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { getAuthLocation } from '@/lib/auth/return-to';

import { RoomJoinForm } from './room-join-form';

export function RoomJoinActions({ canUseAccount, inviteCode }: { canUseAccount: boolean; inviteCode: string }) {
  const t = useTranslations('Rooms.invite');

  if (canUseAccount) return <RoomJoinForm inviteCode={inviteCode} />;

  const signIn = getAuthLocation(APP_ROUTES.login, getRoomInvitationPath(inviteCode));

  return (
    <div className='flex flex-col gap-3 sm:flex-row'>
      <Button asChild size='lg' className='min-h-11'>
        <Link href={signIn} prefetch={false}>{t('signIn')}</Link>
      </Button>
      <RoomJoinForm inviteCode={inviteCode} asGuest />
    </div>
  );
}
