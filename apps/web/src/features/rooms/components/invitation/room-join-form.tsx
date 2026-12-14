import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { useTranslations } from 'next-intl';
import { type SubmitEvent, useEffect, useRef } from 'react';

import { Alert } from '@/components/feedback';
import { Form, SubmitButton } from '@/components/forms';
import { cn } from '@/lib/utils';

export function RoomJoinForm({ asGuest, isPending, isRoomFull, onJoin }: {
  asGuest: boolean;
  isPending: boolean;
  isRoomFull: boolean;
  onJoin: () => void;
}) {
  const t = useTranslations('Rooms');
  const submitButton = useRef<HTMLButtonElement>(null);
  const hadSubmitFocus = useRef(false);

  useEffect(() => {
    if (!isPending && isRoomFull && hadSubmitFocus.current && document.activeElement === document.body) {
      submitButton.current?.focus({ preventScroll: true });
    }
  }, [isPending, isRoomFull]);

  function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    hadSubmitFocus.current = document.activeElement === submitButton.current;
    onJoin();
  }

  return (
    <Form className='flex min-w-0 flex-col items-start gap-3' onSubmit={handleSubmit} aria-busy={isPending}>
      <SubmitButton
        ref={submitButton}
        className={cn('min-h-11', asGuest && 'w-full sm:w-auto')}
        size='lg'
        variant={asGuest ? 'outline' : 'default'}
        isSubmitting={isPending}
        mainText={t(asGuest ? 'invite.continueAsGuest' : 'invite.join')}
        submittingText={t('invite.joining')}
      />
      {isRoomFull && <Alert status='warning' message={t(`errors.${ROOM_ERROR_CODES.full}`)} />}
    </Form>
  );
}
