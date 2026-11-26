import { useTranslations } from 'next-intl';

import { RoomConfirmationButton } from '../room-confirmation-button';

type RegenerateRoomInviteButtonProps = { disabled: boolean; onRegenerate: () => void };

export function RegenerateRoomInviteButton({ disabled, onRegenerate }: RegenerateRoomInviteButtonProps) {
  const t = useTranslations('Rooms.invite.regenerate');

  return (
    <RoomConfirmationButton
      size='lg'
      variant='outline'
      className='min-h-11'
      disabled={disabled}
      action={t('action')}
      title={t('title')}
      description={t('description')}
      onConfirm={onRegenerate}
    />
  );
}
