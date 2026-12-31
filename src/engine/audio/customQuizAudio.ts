import { getCustomQuizAudioBytes } from '../customQuizStore.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChannelBus, getChimeDuckFactor, isChannelAllowed, stopGuessSoundAudio } from './sandboxAndGains.ts';

const decodedBufferCache = new Map<string, AudioBuffer>();

export function clearCustomQuizAudioCache(itemId?: string): void {
  if (itemId) decodedBufferCache.delete(itemId);
  else decodedBufferCache.clear();
}

/**
 * Plays a user-uploaded custom quiz sound through the Web Audio `edu_quiz` bus
 * so it automatically records into MP4/WebM exports and obeys mute/volume controls.
 */
export async function playCustomQuizAudio(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  itemId: string,
  opts?: { gain?: number; skipStop?: boolean },
): Promise<boolean> {
  if (!opts?.skipStop) stopGuessSoundAudio(rt);
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !ensureReady() || !rt.ctx) return false;

  let buffer = decodedBufferCache.get(itemId);
  if (!buffer) {
    const bytes = await getCustomQuizAudioBytes(itemId);
    if (!bytes || !rt.ctx) return false;
    try {
      buffer = await rt.ctx.decodeAudioData(bytes);
      decodedBufferCache.set(itemId, buffer);
    } catch {
      return false;
    }
  }

  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !rt.ctx) return false;
  try {
    const src = rt.ctx.createBufferSource();
    src.buffer = buffer;
    const g = rt.ctx.createGain();
    g.gain.value = Math.min(1.5, (opts?.gain ?? 1.0) * Math.max(0.4, rt.sfxVol) * getChimeDuckFactor(rt));
    src.connect(g);
    g.connect(getChannelBus(rt, 'edu_quiz'));
    rt.activeEduVoiceNodes.add(src);
    src.onended = () => {
      rt.activeEduVoiceNodes.delete(src);
      try { g.disconnect(); } catch { /* ignore */ }
    };
    src.start();
    return true;
  } catch {
    return false;
  }
}
