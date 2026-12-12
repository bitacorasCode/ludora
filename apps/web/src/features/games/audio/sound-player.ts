import type { GameSound } from './game-sounds';
import { getSoundVolume, isSoundMuted, MAX_SOUND_VOLUME } from './sound-settings';

let context: AudioContext | undefined;
let output: GainNode | undefined;
const buffers = new Map<GameSound, Promise<AudioBuffer | null>>();
const playing = new Set<AudioBufferSourceNode>();

/**
 * Browsers only start audio after a user gesture, so call this from one. It creates the
 * context on first use and resumes it after the browser suspends it, as iOS does.
 */
export function unlockAudio() {
  if (!context) {
    context = new AudioContext();
    output = context.createGain();
    output.connect(context.destination);
    applySoundVolume();
  }

  return context.state === 'running' ? Promise.resolve() : context.resume().catch(() => undefined);
}

/** Applies the stored volume at once, also to the sounds that are playing. */
export function applySoundVolume() {
  if (output) output.gain.value = getSoundVolume() / MAX_SOUND_VOLUME;
}

/** Resumes audio that a gesture already enabled, for example after the tab was hidden. */
export function resumeAudio() {
  if (context && context.state !== 'running') void context.resume().catch(() => undefined);
}

function loadSound(sound: GameSound, audio: AudioContext) {
  let buffer = buffers.get(sound);
  if (!buffer) {
    buffer = fetch(sound)
      .then((response) => response.arrayBuffer())
      .then((data) => audio.decodeAudioData(data))
      .catch(() => null);
    buffers.set(sound, buffer);
  }

  return buffer;
}

/** Plays nothing while muted, before the first gesture, or if the clip fails to load. */
export async function playSound(sound: GameSound) {
  if (isSoundMuted() || !context || !output || context.state !== 'running') return;

  const buffer = await loadSound(sound, context);
  if (!buffer || isSoundMuted()) return;

  // Picks up a volume changed in another tab.
  applySoundVolume();
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.connect(output);
  source.addEventListener('ended', () => playing.delete(source));
  playing.add(source);
  source.start();
}

export function stopAllSounds() {
  for (const source of playing) source.stop();
  playing.clear();
}
