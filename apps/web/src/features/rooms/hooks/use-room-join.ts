'use client';

import { useTranslations } from 'next-intl';
import { useTransition } from 'react';

import { APP_ROUTES } from '@/config/routes';
import { useActionErrorToast, useProtectedRequest, useRequestScope } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';
import { withSessionLock } from '@/lib/session/session-lock';

import { joinRoomAsGuest, joinRoomWithAccount, prepareRoomGuest } from '../actions';
import type { RoomReference } from '../schema';

type JoinOperation = (isCurrent: () => boolean) => Promise<ActionResult<RoomReference> | null>;

export function useRoomJoin(inviteCode: string) {
  const t = useTranslations('Rooms.invite');
  const errors = useTranslations('Rooms.errors');
  const { showError, dismissError } = useActionErrorToast({ title: t('error'), featureErrors: errors });
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function submit(operation: JoinOperation) {
    if (isPending) return;

    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await operation(isCurrent);

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        router.replace(`${APP_ROUTES.rooms}/${result.data.id}`);
      } catch {
        if (isCurrent()) showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      }
    });
  }

  function joinWithAccount() {
    submit(() => execute(() => joinRoomWithAccount(inviteCode), { lockSession: true }));
  }

  function joinAsGuest(guestName: string) {
    submit((isCurrent) => withSessionLock(async () => {
      if (!isCurrent()) return null;

      await prepareRoomGuest();

      return isCurrent() ? joinRoomAsGuest(inviteCode, guestName) : null;
    }));
  }

  return { joinWithAccount, joinAsGuest, isPending, dismissError };
}
