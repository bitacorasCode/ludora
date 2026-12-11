'use client';

import { useEffect, useRef } from 'react';

import type { GameSound } from '../game-sounds';
import { playSound } from '../sound-player';

export function useSoundCue(sound: GameSound, cue: string | number | null) {
    const previousCue = useRef(cue);

    useEffect(() => {
        if (cue === previousCue.current) return;

        previousCue.current = cue;
        if (cue !== null) void playSound(sound);
    }, [cue, sound]);
}
