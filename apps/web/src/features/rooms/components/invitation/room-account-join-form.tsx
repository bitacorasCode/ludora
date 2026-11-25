'use client';

import { useTranslations } from 'next-intl';
import type { SubmitEvent } from 'react';

import { SubmitButton } from '@/components/forms';

import { useRoomJoin } from '../../hooks/use-room-join';

export function RoomAccountJoinForm({ inviteCode }: { inviteCode: string }) {
  const t = useTranslations('Rooms.invite');
  const { joinWithAccount, isPending } = useRoomJoin(inviteCode);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    joinWithAccount();
  }

  return (
    <form onSubmit={handleSubmit} aria-busy={isPending} className='w-full max-w-sm'>
      <SubmitButton
        className='min-h-11'
        size='lg'
        isSubmitting={isPending}
        mainText={t('join')}
        submittingText={t('joining')}
      />
    </form>
  );
}
