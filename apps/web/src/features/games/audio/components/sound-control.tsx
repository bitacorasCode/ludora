'use client';

import { VolumeHighIcon, VolumeLowIcon, VolumeOffIcon } from '@hugeicons/core-free-icons';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslations } from 'next-intl';

import { Button, Popover, PopoverContent, PopoverTitle, PopoverTrigger } from '@/components/ui';

import { useSoundPreference } from '../hooks/use-sound-preference';
import { MAX_SOUND_VOLUME } from '../sound-settings';
import { SoundSettings } from './sound-settings';

function getVolumeIcon(isSoundOn: boolean, volume: number) {
  if (!isSoundOn || volume === 0) return VolumeOffIcon;
  return volume < MAX_SOUND_VOLUME / 2 ? VolumeLowIcon : VolumeHighIcon;
}

export function SoundControl({ className }: { className?: string }) {
  const t = useTranslations('GameAudio');
  const { isSoundOn, volume } = useSoundPreference();

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button type='button' size='icon-lg' variant='outline' aria-label={t('sound')} title={t('sound')} className={className}>
          <HugeiconsIcon icon={getVolumeIcon(isSoundOn, volume)} aria-hidden='true' />
        </Button>
      </PopoverTrigger>
      <PopoverContent align='start' className='w-64'>
        <PopoverTitle>{t('sound')}</PopoverTitle>
        <SoundSettings />
      </PopoverContent>
    </Popover>
  );
}
