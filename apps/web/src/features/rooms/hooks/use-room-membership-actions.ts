'use client';

import type { GameId } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';
import { useRef, useTransition } from 'react';
import { toast } from 'sonner';

import { APP_ROUTES, getRoomMatchPath } from '@/config/routes';
import { useActionErrorToast, useProtectedRequest, useRequestScope } from '@/hooks';
import { useRouter } from '@/i18n/navigation';
import { ACTION_ERROR_CODES, type ActionResult, OPERATION_STATUS } from '@/lib/actions';

import { leaveRoom, regenerateRoomInvite, removeRoomPlayer, selectRoomGame, startRoomMatch, transferRoomHost } from '../actions';
import type { RoomViewer } from '../schema';

export function useRoomMembershipActions(roomId: string) {
  const t = useTranslations('Rooms');
  const errors = useTranslations('Rooms.errors');
  const router = useRouter();
  const { execute } = useProtectedRequest();
  const { capture } = useRequestScope();
  const { showError, dismissError } = useActionErrorToast({ title: t('actionError'), featureErrors: errors });
  const [isPending, startTransition] = useTransition();
  const inFlight = useRef(false);

  function submit<TData>(operation: () => Promise<ActionResult<TData>>, onSuccess: (data: TData) => void) {
    if (inFlight.current) return;

    inFlight.current = true;
    dismissError();
    const isCurrent = capture();

    startTransition(async () => {
      try {
        const result = await execute(operation, { lockSession: true });

        if (!result || !isCurrent()) return;
        if (result.status === OPERATION_STATUS.error) {
          showError(result.error);
          return;
        }

        onSuccess(result.data);
      } catch {
        if (isCurrent()) showError({ errorCode: ACTION_ERROR_CODES.unexpected });
      } finally {
        inFlight.current = false;
      }
    });
  }

  function leave(viewer: RoomViewer) {
    submit(() => leaveRoom(roomId, viewer), () => router.replace(APP_ROUTES.games));
  }

  function transferHost(memberId: string, targetMemberId: string, onSuccess: () => void) {
    submit(() => transferRoomHost(roomId, memberId, targetMemberId), () => {
      onSuccess();
      router.refresh();
    });
  }

  function removePlayer(memberId: string, targetMemberId: string) {
    submit(() => removeRoomPlayer(roomId, memberId, targetMemberId), () => router.refresh());
  }

  function regenerateInvite(memberId: string, inviteCode: string) {
    submit(() => regenerateRoomInvite(roomId, memberId, inviteCode), () => {
      toast.success(t('invite.regenerate.success'));
      router.refresh();
    });
  }

  function selectGame(memberId: string, gameId: GameId) {
    submit(() => selectRoomGame(roomId, memberId, gameId), () => router.refresh());
  }

  function startMatch(memberId: string) {
    submit(() => startRoomMatch(roomId, memberId), ({ matchId }) => {
      router.replace(getRoomMatchPath(roomId, matchId));
    });
  }

  return { leave, transferHost, removePlayer, regenerateInvite, selectGame, startMatch, isPending };
}
