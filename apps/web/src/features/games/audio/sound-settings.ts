import { createLocalStorageStore } from '@/lib/storage';

const MUTED_VALUE = 'true';
export const MAX_SOUND_VOLUME = 100;
// Matches the level the game played at before volume became adjustable.
export const DEFAULT_SOUND_VOLUME = 60;

// Sound is on until the player mutes it; the choices are kept per browser, also for guests.
// Muting is kept apart from the volume, so unmuting brings back the chosen level.
const mutedStore = createLocalStorageStore('ludora:sound-muted');
const volumeStore = createLocalStorageStore('ludora:sound-volume');

export function isSoundMuted() {
  return mutedStore.getSnapshot() === MUTED_VALUE;
}

export function setSoundMuted(isMuted: boolean) {
  if (isMuted) mutedStore.set(MUTED_VALUE);
  else mutedStore.remove();
}

/** A percentage from 0 to `MAX_SOUND_VOLUME`. */
export function getSoundVolume() {
  const stored = volumeStore.getSnapshot();
  const volume = stored === null ? Number.NaN : Number(stored);
  return Number.isInteger(volume) && volume >= 0 && volume <= MAX_SOUND_VOLUME ? volume : DEFAULT_SOUND_VOLUME;
}

export function setSoundVolume(volume: number) {
  volumeStore.set(String(volume));
}

export function subscribeToSoundSettings(onChange: () => void) {
  const unsubscribeMuted = mutedStore.subscribe(onChange);
  const unsubscribeVolume = volumeStore.subscribe(onChange);
  return () => {
    unsubscribeMuted();
    unsubscribeVolume();
  };
}
