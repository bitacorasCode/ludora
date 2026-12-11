'use client';

import { VolumeHighIcon, VolumeOffIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';

import { Button } from '@/components/ui';

import { useSoundPreference } from '../hooks/use-sound-preference';

export function SoundToggle({ className }: { className?: string }) {
  const t = useTranslations('GameAudio');
  const { isSoundOn, toggleSound } = useSoundPreference();

  return (
    <Button
      type='button'
      size='icon-lg'
      variant='outline'
      aria-pressed={isSoundOn}
      aria-label={t('sound')}
      title={t('sound')}
      className={className}
      onClick={() => {
        void toggleSound(!isSoundOn);
      }}
    >
      <HugeiconsIcon
        icon={isSoundOn ? VolumeHighIcon : VolumeOffIcon}
        aria-hidden='true'
      />
    </Button>
  );
}
