import { cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { setPageVisibility } from '../../../../../test/fixtures/page-visibility';
import { GAME_SOUND } from '../game-sounds';
import { playSound } from '../sound-player';
import { type SoundCue, useSoundCues } from './use-sound-cues';

vi.mock('../sound-player', () => ({ playSound: vi.fn() }));

const attackCue = { id: 'attack', sound: GAME_SOUND.diceSettle, key: 10 };
const turnCue = { id: 'turn', sound: GAME_SOUND.turnStart, key: 'turns:2', playsInBackground: true };

function renderCues(cues: readonly SoundCue[]) {
  return renderHook(({ current }) => useSoundCues(current), { initialProps: { current: cues } });
}

describe('useSoundCues', () => {
  beforeEach(() => {
    vi.mocked(playSound).mockReset();
    setPageVisibility('visible');
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('does not replay the cues already present when a match mounts', () => {
    renderCues([attackCue, turnCue]);

    expect(playSound).not.toHaveBeenCalled();
  });

  it('plays a new non-null key once and ignores repeated or cleared keys', () => {
    const { rerender } = renderCues([{ ...attackCue, key: null }]);
    rerender({ current: [attackCue] });
    rerender({ current: [{ ...attackCue }] });
    rerender({ current: [{ ...attackCue, key: null }] });
    expect(playSound).toHaveBeenCalledExactlyOnceWith(attackCue.sound);

    rerender({ current: [{ ...attackCue, key: attackCue.key + 1 }] });
    expect(playSound).toHaveBeenCalledTimes(2);
  });

  it('plays only background cues in a hidden tab and does not replay skipped sounds on return', () => {
    const { rerender } = renderCues([{ ...attackCue, key: null }, { ...turnCue, key: null }]);
    setPageVisibility('hidden');
    rerender({ current: [attackCue, turnCue] });
    expect(playSound).toHaveBeenCalledExactlyOnceWith(turnCue.sound);

    setPageVisibility('visible');
    rerender({ current: [turnCue, attackCue] });
    expect(playSound).toHaveBeenCalledOnce();
  });
});
