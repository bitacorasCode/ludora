'use client';

import { ROOM_ERROR_CODES } from '@ludora/contracts/rooms';
import { useTranslations } from 'next-intl';
import { useState, useTransition } from 'react';

import { APP_ROUTES } from '@/config/routes';
import { useActionErrorToast, useProtectedRequest, useRequestScope } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';
import { withSessionLock } from '@/lib/session/session-lock';

import { joinRoomAsGuest, joinRoomWithAccount, prepareRoomGuest } from '../actions';
import type { RoomReference } from '../schema';

type JoinOperation = (isCurrent: () => boolean) => Promise<ActionResult<RoomReference> | null>;
type JoinErrorCode = typeof ROOM_ERROR_CODES.full | typeof ROOM_ERROR_CODES.invitationInvalid;

export function useRoomJoin(inviteCode: string) {
  const t = useTranslations('Rooms.invite');
  const errors = useTranslations('Rooms.errors');
  const { showError, dismissError } = useActionErrorToast({ title: t('error'), featureErrors: errors });
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const router = useRouter();
  const [joinErrorCode, setJoinErrorCode] = useState<JoinErrorCode | null>(null);
  const [isPending, startTransition] = useTransition();
  const isInvitationInvalid = joinErrorCode === ROOM_ERROR_CODES.invitationInvalid;

  function submit(operation: JoinOperation) {
    if (isPending || isInvitationInvalid) return;

    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await operation(isCurrent);

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          const { errorCode } = result.error;

          if (errorCode === ROOM_ERROR_CODES.full || errorCode === ROOM_ERROR_CODES.invitationInvalid) {
            setJoinErrorCode(errorCode);
            return;
          }

          setJoinErrorCode(null);
          showError(result.error);
          return;
        }

        router.replace(`${APP_ROUTES.rooms}/${result.data.id}`);
      } catch {
        if (!isCurrent()) return;

        setJoinErrorCode(null);
        showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      }
    });
  }

  function joinWithAccount() {
    submit(() => execute(() => joinRoomWithAccount(inviteCode), { lockSession: true }));
  }

  function joinAsGuest() {
    submit(async (isCurrent) => {
      await withSessionLock(async () => {
        if (isCurrent()) await prepareRoomGuest();
      });

      if (!isCurrent()) return null;
      return execute(() => joinRoomAsGuest(inviteCode), { lockSession: true });
    });
  }

  return {
    joinWithAccount,
    joinAsGuest,
    isInvitationInvalid,
    isPending,
    isRoomFull: joinErrorCode === ROOM_ERROR_CODES.full,
  };
}
