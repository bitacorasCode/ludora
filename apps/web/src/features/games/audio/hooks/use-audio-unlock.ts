'use client';

import { useEffect } from 'react';

import { resumeAudio, unlockAudio } from '../sound-player';

const UNLOCK_EVENTS = ['pointerdown', 'keydown'] as const;

/** Enables audio with the first interaction on the page, and again after the tab returns. */
export function useAudioUnlock() {
  useEffect(() => {
    function unlock() {
      void unlockAudio();
    }

    function resumeWhenVisible() {
      if (document.visibilityState === 'visible') resumeAudio();
    }

    for (const event of UNLOCK_EVENTS) document.addEventListener(event, unlock, { capture: true });
    document.addEventListener('visibilitychange', resumeWhenVisible);

    return () => {
      for (const event of UNLOCK_EVENTS) document.removeEventListener(event, unlock, { capture: true });
      document.removeEventListener('visibilitychange', resumeWhenVisible);
    };
  }, []);
}
