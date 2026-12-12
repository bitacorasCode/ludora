import { SoundSwitch } from './sound-switch';
import { VolumeSlider } from './volume-slider';

export function SoundSettings() {
  return (
    <div className='grid gap-2'>
      <SoundSwitch />
      <VolumeSlider />
    </div>
  );
}
