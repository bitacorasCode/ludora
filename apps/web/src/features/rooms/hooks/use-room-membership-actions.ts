'use client';

import type { GameId } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';
import { toast } from 'sonner';

import { APP_ROUTES, getRoomMatchPath } from '@/config/routes';
import { useProtectedSubmission } from '@/hooks';
import { useRouter } from '@/i18n/navigation';

import { leaveRoom, regenerateRoomInvite, removeRoomPlayer, selectRoomGame, startRoomMatch, transferRoomHost } from '../actions';
import type { RoomViewer } from '../schema';

export function useRoomMembershipActions(roomId: string) {
  const t = useTranslations('Rooms');
  const errors = useTranslations('Rooms.errors');
  const router = useRouter();
  const { submit, isPending } = useProtectedSubmission({
    title: t('actionError'),
    featureErrors: errors,
    lockSession: true,
  });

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
