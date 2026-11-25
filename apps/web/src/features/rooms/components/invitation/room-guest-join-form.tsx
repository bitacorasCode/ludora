'use client';

import { ROOM_GUEST_NAME_MAX_LENGTH } from '@ludora/contracts/rooms';
import { useTranslations } from 'next-intl';
import { type SubmitEvent, useId, useRef, useState } from 'react';

import { SubmitButton } from '@/components/forms';
import { Button, Field, FieldError, FieldLabel, Input } from '@/components/ui';
import { Link } from '@/i18n/navigation';
import type { getAuthLocation } from '@/lib/auth/return-to';

import { useRoomJoin } from '../../hooks/use-room-join';
import { roomGuestNameSchema } from '../../schema';

type RoomGuestJoinFormProps = {
  inviteCode: string;
  signIn: ReturnType<typeof getAuthLocation>;
};

export function RoomGuestJoinForm({ inviteCode, signIn }: RoomGuestJoinFormProps) {
  const t = useTranslations('Rooms.invite');
  const { joinAsGuest, isPending, dismissError } = useRoomJoin(inviteCode);
  const nameId = useId();
  const nameErrorId = `${nameId}-error`;
  const nameInput = useRef<HTMLInputElement>(null);
  const [invalidName, setInvalidName] = useState(false);

  function clearNameFeedback() {
    setInvalidName(false);
    dismissError();
  }

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isPending) return;

    const name = roomGuestNameSchema.safeParse(new FormData(event.currentTarget).get('name'));

    if (!name.success) {
      setInvalidName(true);
      nameInput.current?.focus();
      return;
    }

    joinAsGuest(name.data);
  }

  return (
    <form onSubmit={handleSubmit} noValidate aria-busy={isPending} className='grid w-full max-w-sm gap-4'>
      <Field data-invalid={invalidName}>
        <FieldLabel htmlFor={nameId}>{t('guestName.label')}</FieldLabel>
        <Input
          ref={nameInput}
          id={nameId}
          name='name'
          aria-invalid={invalidName}
          aria-describedby={invalidName ? nameErrorId : undefined}
          onChange={clearNameFeedback}
          autoComplete='nickname'
          autoFocus
          maxLength={ROOM_GUEST_NAME_MAX_LENGTH}
          disabled={isPending}
          required
        />
        {invalidName && <FieldError id={nameErrorId}>{t('guestName.required')}</FieldError>}
      </Field>
      <div className='flex flex-wrap items-center gap-3'>
        <SubmitButton
          className='min-h-11'
          size='lg'
          isSubmitting={isPending}
          mainText={t('join')}
          submittingText={t('joining')}
        />
        <Button asChild variant='link'>
          <Link href={signIn} prefetch={false}>{t('signIn')}</Link>
        </Button>
      </div>
    </form>
  );
}
