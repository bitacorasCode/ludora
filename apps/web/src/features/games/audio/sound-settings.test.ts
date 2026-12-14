import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_SOUND_VOLUME, getSoundVolume, isSoundMuted, MAX_SOUND_VOLUME, setSoundMuted, setSoundVolume, subscribeToSoundSettings,
} from './sound-settings';

const volumeKey = 'ludora:sound-volume';

describe('sound settings', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it.each([null, 'invalid', '-1', '12.5', String(MAX_SOUND_VOLUME + 1)])('uses the default for stored volume %s', (stored) => {
    if (stored !== null) localStorage.setItem(volumeKey, stored);

    expect(getSoundVolume()).toBe(DEFAULT_SOUND_VOLUME);
  });

  it.each([0, 42, MAX_SOUND_VOLUME])('round-trips volume %i', (volume) => {
    setSoundVolume(volume);

    expect(localStorage.getItem(volumeKey)).toBe(String(volume));
    expect(getSoundVolume()).toBe(volume);
  });

  it('preserves the chosen volume when muting and notifies settings subscribers', () => {
    const onChange = vi.fn();
    const unsubscribe = subscribeToSoundSettings(onChange);
    try {
      setSoundVolume(42);
      setSoundMuted(true);
      expect(isSoundMuted()).toBe(true);
      expect(getSoundVolume()).toBe(42);

      setSoundMuted(false);
      expect(isSoundMuted()).toBe(false);
      expect(getSoundVolume()).toBe(42);
      expect(onChange).toHaveBeenCalledTimes(3);
    } finally {
      unsubscribe();
    }
  });
});
