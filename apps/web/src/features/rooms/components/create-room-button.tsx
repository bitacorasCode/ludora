'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { Button, Spinner } from '@/components/ui';
import { APP_ROUTES } from '@/config/routes';
import { useActionErrorToast } from '@/hooks/use-action-error-toast';
import { useProtectedRequest } from '@/hooks/use-protected-request';
import { useRouter } from '@/i18n/navigation';
import { ACTION_ERROR_CODES, OPERATION_STATUS } from '@/lib/actions';

import { createPrivateRoom } from '../actions';

export function CreateRoomButton() {
  const t = useTranslations('Rooms.create');
  const router = useRouter();
  const { execute } = useProtectedRequest();
  const { showError, dismissError } = useActionErrorToast({ title: t('error') });
  const [isPending, startTransition] = useTransition();

  function handleCreateRoom() {
    dismissError();
    startTransition(async () => {
      try {
        const result = await execute(createPrivateRoom, { lockSession: true });

        if (!result) return;

        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        router.push(`${APP_ROUTES.rooms}/${result.data.id}`);
      } catch {
        showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      }
    });
  }

  return (
    <Button
      type='button'
      size='lg'
      className='min-h-11 self-start sm:self-center'
      onClick={handleCreateRoom}
      disabled={isPending}
      aria-busy={isPending}
    >
      {isPending && (
        <Spinner
          aria-hidden='true'
          role='presentation'
          aria-label={undefined}
          className='motion-reduce:animate-none'
        />
      )}
      {t(isPending ? 'pending' : 'action')}
    </Button>
  );
}
