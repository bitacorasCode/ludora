'use client';

import { useFormatter, useTranslations } from 'next-intl';

import { Slider } from '@/components/ui';

import { useSoundPreference } from '../hooks/use-sound-preference';
import { MAX_SOUND_VOLUME } from '../sound-settings';

export function VolumeSlider() {
  const t = useTranslations('GameAudio');
  const format = useFormatter();
  const { isSoundOn, volume, changeVolume, previewVolume } = useSoundPreference();

  return (
    <div className='flex w-full min-w-40 items-center gap-3'>
      <Slider
        aria-label={t('volume')}
        value={[volume]}
        max={MAX_SOUND_VOLUME}
        disabled={!isSoundOn}
        onValueChange={([nextVolume]) => changeVolume(nextVolume)}
        onValueCommit={() => { void previewVolume(); }}
      />
      <span aria-hidden='true' className='w-10 shrink-0 text-right text-sm text-muted-foreground tabular-nums'>
        {format.number(volume / MAX_SOUND_VOLUME, { style: 'percent' })}
      </span>
    </div>
  );
}
