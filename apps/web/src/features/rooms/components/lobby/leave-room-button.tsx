'use client';

import { useTranslations } from 'next-intl';

import { RoomConfirmationButton } from './room-confirmation-button';

type LeaveRoomButtonProps = { isHost: boolean; disabled: boolean; onLeave: () => void };

export function LeaveRoomButton({ isHost, disabled, onLeave }: LeaveRoomButtonProps) {
  const t = useTranslations('Rooms.leave');
  return (
    <RoomConfirmationButton
      variant='outline'
      className='min-h-11 self-start'
      disabled={disabled}
      action={t('action')}
      title={t('title')}
      description={t(isHost ? 'hostDescription' : 'description')}
      onConfirm={onLeave}
    />
  );
}
