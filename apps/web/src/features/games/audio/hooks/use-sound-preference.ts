'use client';

import { useSyncExternalStore } from 'react';

import { GAME_SOUND } from '../game-sounds';
import { playSound, stopAllSounds, unlockAudio } from '../sound-player';
import { isSoundMuted, setSoundMuted, subscribeToSoundSettings } from '../sound-settings';

const isMutedOnServer = () => false;

/** Turning sound on plays a short chime, so the player hears the volume right away. */
export function useSoundPreference() {
    const isSoundOn = !useSyncExternalStore(subscribeToSoundSettings, isSoundMuted, isMutedOnServer);

    async function toggleSound(isOn: boolean) {
        setSoundMuted(!isOn);
        if (!isOn) {
            stopAllSounds();
            return;
        }

        await unlockAudio();
        void playSound(GAME_SOUND.turnStart);
    }

    return { isSoundOn, toggleSound };
}
