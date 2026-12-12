'use client';

import { useEffect, useRef } from 'react';

import type { GameSound } from '../game-sounds';
import { playSound } from '../sound-player';

export type SoundCue = {
  /** Names the moment, so each key is compared with the previous key of the same moment. */
  id: string;
  sound: GameSound;
  /** Identifies the occurrence on screen, or null when there is none. */
  key: string | number | null;
  /** Only cues that call the player back play while the page is hidden. */
  playsInBackground?: boolean;
};

/**
 * Plays a cue's sound each time its key changes to a new non-null value. The keys on mount are
 * only the starting point, so opening or reloading a match replays nothing.
 */
export function useSoundCues(cues: readonly SoundCue[]) {
  const previousKeys = useRef<ReadonlyMap<string, SoundCue['key']>>(null);

  useEffect(() => {
    const previous = previousKeys.current;
    previousKeys.current = new Map(cues.map(({ id, key }) => [id, key]));
    if (!previous) return;

    const isHidden = document.visibilityState === 'hidden';
    for (const { id, sound, key, playsInBackground } of cues) {
      if (key !== null && key !== previous.get(id) && (!isHidden || playsInBackground)) void playSound(sound);
    }
  }, [cues]);
}
