import { useTranslations } from 'next-intl';

import type { RoomMember } from '../../../schema';
import { RoomConfirmationButton } from '../room-confirmation-button';

type KickRoomMemberButtonProps = {
  member: RoomMember;
  displayName: string;
  disabled: boolean;
  onRemove: (memberId: string) => void;
};

export function KickRoomMemberButton({ member, displayName, disabled, onRemove }: KickRoomMemberButtonProps) {
  const t = useTranslations('Rooms.kick');

  function removeMember() {
    onRemove(member.id);
  }

  return (
    <RoomConfirmationButton
      size='sm'
      variant='ghost'
      className='min-h-11 text-destructive hover:text-destructive'
      disabled={disabled}
      aria-label={t('actionForPlayer', { name: displayName })}
      action={t('action')}
      title={t('title', { name: displayName })}
      description={t(member.isRegistered ? 'description' : 'guestDescription')}
      onConfirm={removeMember}
    />
  );
}
