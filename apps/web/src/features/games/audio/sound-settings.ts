import { createLocalStorageStore } from '@/lib/storage';

const MUTED_VALUE = 'true';

// Sound is on until the player mutes it; the choice is kept per browser, also for guests.
const mutedStore = createLocalStorageStore('ludora:sound-muted');

export function isSoundMuted() {
  return mutedStore.getSnapshot() === MUTED_VALUE;
}

export function setSoundMuted(isMuted: boolean) {
  if (isMuted) mutedStore.set(MUTED_VALUE);
  else mutedStore.remove();
}

export const subscribeToSoundSettings = mutedStore.subscribe;
