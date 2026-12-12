'use client';

import { useSyncExternalStore } from 'react';

import { GAME_SOUND } from '../game-sounds';
import { applySoundVolume, playSound, stopAllSounds, unlockAudio } from '../sound-player';
import {
    DEFAULT_SOUND_VOLUME,
    getSoundVolume,
    isSoundMuted,
    setSoundMuted,
    setSoundVolume,
    subscribeToSoundSettings,
} from '../sound-settings';

// The server cannot read browser storage, so it renders the defaults and the client updates after hydrating.
const isMutedOnServer = () => false;
const getServerVolume = () => DEFAULT_SOUND_VOLUME;

/** Turning sound on or choosing a volume plays a short chime, so the player hears the level right away. */
export function useSoundPreference() {
    const isSoundOn = !useSyncExternalStore(subscribeToSoundSettings, isSoundMuted, isMutedOnServer);
    const volume = useSyncExternalStore(subscribeToSoundSettings, getSoundVolume, getServerVolume);

    async function playChime() {
        await unlockAudio();
        void playSound(GAME_SOUND.turnStart);
    }

    async function toggleSound(isOn: boolean) {
        setSoundMuted(!isOn);
        if (!isOn) {
            stopAllSounds();
            return;
        }

        await playChime();
    }

    function changeVolume(nextVolume: number) {
        setSoundVolume(nextVolume);
        applySoundVolume();
    }

    return { isSoundOn, volume, toggleSound, changeVolume, previewVolume: playChime };
}
