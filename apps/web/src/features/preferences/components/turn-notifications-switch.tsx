'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { Switch } from '@/components/ui';
import { useTurnNotifications } from '@/features/games/alerts/hooks/use-turn-notifications';
import { TURN_NOTIFICATIONS } from '@/features/games/alerts/turn-notifications';

export function TurnNotificationsSwitch() {
  const t = useTranslations('TurnNotificationsSwitch');
  const id = useId();
  const { status, toggleTurnNotifications } = useTurnNotifications();
  const isOn = status === TURN_NOTIFICATIONS.on;
  const isAvailable = status !== TURN_NOTIFICATIONS.unsupported && status !== TURN_NOTIFICATIONS.blocked;

  return (
    <div className='flex items-center gap-2'>
      <Switch
        id={id}
        aria-label={t('label')}
        checked={isOn}
        disabled={!isAvailable}
        onCheckedChange={(checked) => { void toggleTurnNotifications(checked); }}
      />
      <span className='text-sm text-muted-foreground'>{t(status)}</span>
    </div>
  );
}
