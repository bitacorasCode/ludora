'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';

import { Button } from '@/components/ui';
import { APP_ROUTES, getRoomInvitationPath } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { getAuthLocation } from '@/lib/auth/return-to';

import { RoomAccountJoinForm } from './room-account-join-form';
import { RoomGuestJoinForm } from './room-guest-join-form';

export function RoomJoinActions({ canUseAccount, inviteCode }: { canUseAccount: boolean; inviteCode: string }) {
  const t = useTranslations('Rooms.invite');
  const [showGuestForm, setShowGuestForm] = useState(false);

  function revealGuestForm() {
    setShowGuestForm(true);
  }

  if (canUseAccount) return <RoomAccountJoinForm inviteCode={inviteCode} />;

  const signIn = getAuthLocation(APP_ROUTES.login, getRoomInvitationPath(inviteCode));

  if (showGuestForm) return <RoomGuestJoinForm inviteCode={inviteCode} signIn={signIn} />;

  return (
    <div className='flex flex-col gap-3 sm:flex-row'>
      <Button asChild size='lg' className='min-h-11'>
        <Link href={signIn} prefetch={false}>{t('signIn')}</Link>
      </Button>
      <Button type='button' size='lg' variant='outline' className='min-h-11' onClick={revealGuestForm}>
        {t('continueAsGuest')}
      </Button>
    </div>
  );
}
