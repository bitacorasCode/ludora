'use client';

import { useTranslations } from 'next-intl';
import type { SubmitEvent } from 'react';

import { SubmitButton } from '@/components/forms';
import { cn } from '@/lib/utils';

import { useRoomJoin } from '../../hooks/use-room-join';

export function RoomJoinForm({ inviteCode, asGuest = false }: { inviteCode: string; asGuest?: boolean }) {
  const t = useTranslations('Rooms.invite');
  const { joinWithAccount, joinAsGuest, isPending } = useRoomJoin(inviteCode);
  const join = asGuest ? joinAsGuest : joinWithAccount;

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    join();
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isPending}>
      <SubmitButton
        className={cn('min-h-11', asGuest && 'w-full sm:w-auto')}
        size='lg'
        variant={asGuest ? 'outline' : 'default'}
        isSubmitting={isPending}
        mainText={t(asGuest ? 'continueAsGuest' : 'join')}
        submittingText={t('joining')}
      />
    </form>
  );
}
