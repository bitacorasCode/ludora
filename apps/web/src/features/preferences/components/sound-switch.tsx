'use client';

import { useTranslations } from 'next-intl';
import { useId } from 'react';

import { Switch } from '@/components/ui';
import { useSoundPreference } from '@/features/games/audio/hooks/use-sound-preference';

export function SoundSwitch() {
  const t = useTranslations('SoundSwitch');
  const id = useId();
  const { isSoundOn, toggleSound } = useSoundPreference();

  return (
    <div className='flex items-center gap-2'>
      <Switch
        id={id}
        aria-label={t('label')}
        checked={isSoundOn}
        onCheckedChange={(checked) => {
          void toggleSound(checked);
        }}
      />
      <span aria-hidden='true' className='text-sm text-muted-foreground'>
        {t(isSoundOn ? 'on' : 'off')}
      </span>
    </div>
  );
}
