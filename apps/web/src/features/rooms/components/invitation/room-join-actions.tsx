'use client';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { useTranslations } from 'next-intl';
import { useEffect, useRef } from 'react';

import { Alert } from '@/components/feedback';
import { BodyText } from '@/components/typography';
import { Button } from '@/components/ui';
import { APP_ROUTES, getRoomInvitationPath } from '@/config/routes';
import { Link } from '@/i18n/navigation';
import { getAuthLocation } from '@/lib/auth/return-to';

import { useRoomJoin } from '../../hooks/use-room-join';
import { RoomJoinForm } from './room-join-form';

export function RoomJoinActions({ canUseAccount, inviteCode }: { canUseAccount: boolean; inviteCode: string }) {
  const t = useTranslations('Rooms');
  const { joinWithAccount, joinAsGuest, isInvitationInvalid, isPending, isRoomFull } = useRoomJoin(inviteCode);
  const backLink = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (isInvitationInvalid && document.activeElement === document.body) {
      backLink.current?.focus({ preventScroll: true });
    }
  }, [isInvitationInvalid]);

  const signIn = getAuthLocation(APP_ROUTES.login, getRoomInvitationPath(inviteCode));
  const joinForm = (
    <RoomJoinForm
      asGuest={!canUseAccount}
      isPending={isPending}
      isRoomFull={isRoomFull}
      onJoin={canUseAccount ? joinWithAccount : joinAsGuest}
    />
  );

  return (
    <>
      {isInvitationInvalid ? (
        <Alert status='warning' message={t(`errors.${ROOM_ERROR_CODES.invitationInvalid}`)} />
      ) : (
        <>
          <BodyText>{t(canUseAccount ? 'invite.accountDescription' : 'invite.description')}</BodyText>
          {canUseAccount ? joinForm : (
            <div className='flex flex-col gap-3 sm:flex-row sm:items-start'>
              <Button asChild size='lg' className='min-h-11'>
                <Link href={signIn} prefetch={false}>{t('invite.signIn')}</Link>
              </Button>
              {joinForm}
            </div>
          )}
        </>
      )}
      <Button asChild variant='link' className='min-h-11 self-start px-0'>
        <Link ref={backLink} href={APP_ROUTES.games}>{t('backToGames')}</Link>
      </Button>
    </>
  );
}
