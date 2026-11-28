'use client';

import type { GameId } from '@ludora/contracts/games';
import { useTranslations } from 'next-intl';

import { PageTitle } from '@/components/typography';
import { getRoomInvitationPath } from '@/config/routes';
import { getPathname } from '@/i18n/navigation';
import type { Locale } from '@/i18n/routing';

import { useRoomMembershipActions } from '../../hooks/use-room-membership-actions';
import { useRoomPresence } from '../../hooks/use-room-presence';
import { useRoomRoster } from '../../hooks/use-room-roster';
import type { RoomDetails } from '../../schema';
import { CopyRoomInvite } from './host/copy-room-invite';
import { RegenerateRoomInviteButton } from './host/regenerate-room-invite-button';
import { TransferRoomHostDialog } from './host/transfer-room-host-dialog';
import { LeaveRoomButton } from './leave-room-button';
import { RoomGameSelection } from './room-game-selection';
import { RoomMembers } from './room-members';

type RoomLobbyProps = { roomId: string; initialRoom: RoomDetails; locale: Locale };

export function RoomLobby({ roomId, initialRoom, locale }: RoomLobbyProps) {
  const t = useTranslations('Rooms');
  const room = useRoomRoster(roomId, initialRoom);
  const { leave, transferHost, removePlayer, regenerateInvite, selectGame, startMatch, isPending } = useRoomMembershipActions(roomId);
  const { inviteCode, members, selectedGameId, viewer } = room;
  useRoomPresence(roomId, viewer);

  const invitationPath = inviteCode
    ? getPathname({ href: getRoomInvitationPath(inviteCode), locale })
    : null;
  const hostCandidates = members.filter(
    (member) => member.isRegistered && member.isConnected && member.id !== viewer.memberId,
  );
  const connectedPlayers = members.filter((member) => member.isConnected).length;

  function leaveCurrentRoom() {
    leave(viewer);
  }

  function transferToMember(targetMemberId: string, onSuccess: () => void) {
    transferHost(viewer.memberId, targetMemberId, onSuccess);
  }

  function removeAnotherMember(targetMemberId: string) {
    removePlayer(viewer.memberId, targetMemberId);
  }

  function regenerateCurrentInvite() {
    if (inviteCode) regenerateInvite(viewer.memberId, inviteCode);
  }

  function selectCurrentGame(gameId: GameId) {
    selectGame(viewer.memberId, gameId);
  }

  function startSelectedMatch() {
    startMatch(viewer.memberId);
  }

  return (
    <>
      <div className='flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'>
        <PageTitle>{t('title')}</PageTitle>
        {invitationPath && (
          <div className='flex flex-wrap items-start gap-2 lg:justify-end'>
            <CopyRoomInvite key={invitationPath} invitationPath={invitationPath} disabled={isPending} />
            {hostCandidates.length > 0 && (
              <TransferRoomHostDialog
                candidates={hostCandidates}
                isPending={isPending}
                onTransfer={transferToMember}
              />
            )}
            <RegenerateRoomInviteButton
              key={inviteCode}
              disabled={isPending}
              onRegenerate={regenerateCurrentInvite}
            />
          </div>
        )}
      </div>
      <RoomMembers roster={room} isPending={isPending} onRemoveMember={inviteCode ? removeAnotherMember : undefined} />
      <RoomGameSelection
        selectedGameId={selectedGameId}
        connectedPlayers={connectedPlayers}
        isPending={isPending}
        onSelect={inviteCode ? selectCurrentGame : undefined}
        onStart={inviteCode ? startSelectedMatch : undefined}
      />
      <LeaveRoomButton
        isHost={invitationPath !== null}
        disabled={isPending}
        onLeave={leaveCurrentRoom}
      />
    </>
  );
}
