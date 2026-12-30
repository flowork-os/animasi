import { normalizeSfxFolderKey, pickRandomIndexAntiRepeat } from '../../sim/sfxLibrary.ts';
import type { AudioChannel } from '../../sim/audioSandbox.ts';
import { getEntityAudioUrl } from '../../entities/loader.ts';
import type { EntityAudioSlot } from '../../entities/types.ts';
import { getWeaponAudioUrls } from '../../weapons/loader.ts';
import type { AudioRuntime, SfxPlayOptions } from './runtime.ts';
import { getChannelBus, getDuckFactor, isChannelAllowed } from './sandboxAndGains.ts';
import { sendEcho } from './dspPrimitives.ts';

export function playAiBuffer(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  category: string,
  opts?: SfxPlayOptions,
): boolean {
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return false;
  const ch: AudioChannel =
    opts?.channel ??
    (opts?.isVocal ? 'vocal_reaction' : opts?.isEduVoice ? 'edu_quiz' : 'world_sfx');
  if (!isChannelAllowed(rt, ch)) return false;
  const key = normalizeSfxFolderKey(category);
  const pool = rt.sfxBuffers.get(key);
  if (!pool || pool.length === 0) return false;
  const lastIdx = rt.lastSfxIdxByFolder.get(key) ?? -1;
  const idx = pickRandomIndexAntiRepeat(pool.length, lastIdx);
  if (idx < 0) return false;
  rt.lastSfxIdxByFolder.set(key, idx);
  const buf = pool[idx];
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, ch);
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const rMin = opts?.rateMin ?? 0.94;
  const rMax = opts?.rateMax ?? 1.07;
  src.playbackRate.value = rMin + Math.random() * (rMax - rMin);
  const gain = rt.ctx.createGain();
  const target = (opts?.gain ?? 0.85) * rt.sfxVol * getDuckFactor(rt);
  if (target <= 0.012) return false;
  gain.gain.setValueAtTime(Math.max(0.004, Math.min(1.15, target)), now);
  src.connect(gain);
  gain.connect(bus);
  const echoSend = (opts?.echoMix ?? 0.18) > 0 ? sendEcho(rt, gain, opts?.echoMix ?? 0.18, ch) : null;
  const trackVocal = Boolean(opts?.isVocal);
  const trackEdu = Boolean(opts?.isEduVoice);
  if (trackVocal) rt.activeVocalVoices += 1;
  if (trackEdu) rt.activeEduVoiceNodes.add(src);
  let released = false;
  const releaseVoice = () => {
    if (released) return;
    released = true;
    if (trackVocal) rt.activeVocalVoices = Math.max(0, rt.activeVocalVoices - 1);
    if (trackEdu) rt.activeEduVoiceNodes.delete(src);
    try {
      src.disconnect();
      gain.disconnect();
      echoSend?.disconnect();
    } catch {
      // already disconnected
    }
  };
  src.onended = releaseVoice;
  if (typeof window !== 'undefined') {
    const safeMs = Math.max(900, Math.round((buf.duration / Math.max(0.5, src.playbackRate.value)) * 1000) + 450);
    window.setTimeout(releaseVoice, safeMs);
  }
  try {
    src.start(now);
  } catch {
    releaseVoice();
    return false;
  }
  return true;
}

export function playSfxFromFolders(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  folders: readonly string[] | undefined,
  opts?: SfxPlayOptions,
): boolean {
  if (!Array.isArray(folders) || folders.length === 0) return false;
  for (const folder of folders) {
    if (playAiBuffer(rt, ensureReady, folder, opts)) return true;
  }
  return false;
}

export function resolveSfxBuffer(rt: AudioRuntime, folders: readonly string[] | undefined): AudioBuffer | null {
  if (!Array.isArray(folders) || folders.length === 0) return null;
  for (const folder of folders) {
    const key = normalizeSfxFolderKey(folder);
    const pool = rt.sfxBuffers.get(key);
    if (!pool || pool.length === 0) continue;
    const lastIdx = rt.lastSfxIdxByFolder.get(key) ?? -1;
    const idx = pickRandomIndexAntiRepeat(pool.length, lastIdx);
    if (idx < 0) continue;
    rt.lastSfxIdxByFolder.set(key, idx);
    return pool[idx];
  }
  return null;
}

export function scheduleBufferAt(
  rt: AudioRuntime,
  buf: AudioBuffer,
  startTime: number,
  opts?: { gain?: number; echoMix?: number },
): number {
  if (!rt.ctx || !rt.masterGain || !isChannelAllowed(rt, 'edu_quiz')) return 0;
  const bus = getChannelBus(rt, 'edu_quiz');
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const gain = rt.ctx.createGain();
  const target = (opts?.gain ?? 0.96) * rt.sfxVol * getDuckFactor(rt);
  gain.gain.setValueAtTime(Math.max(0.05, Math.min(1.15, target)), startTime);
  src.connect(gain);
  gain.connect(bus);
  const echoSend = (opts?.echoMix ?? 0.08) > 0 ? sendEcho(rt, gain, opts?.echoMix ?? 0.08, 'edu_quiz') : null;
  rt.activeEduVoiceNodes.add(src);
  src.onended = () => {
    rt.activeEduVoiceNodes.delete(src);
    try {
      src.disconnect();
      gain.disconnect();
      echoSend?.disconnect();
    } catch {
      // already disconnected
    }
  };
  try {
    src.start(startTime);
  } catch {
    rt.activeEduVoiceNodes.delete(src);
    return 0;
  }
  return Number.isFinite(buf.duration) ? buf.duration : 0;
}

export function playEntitySlotAudio(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  assetId: string,
  slot: EntityAudioSlot,
  opts?: { gain?: number; rate?: number; echoMix?: number; isEduVoice?: boolean; channel?: AudioChannel },
): boolean {
  const url = getEntityAudioUrl(assetId, slot);
  if (!url) return false;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return false;
  const ch: AudioChannel = opts?.channel ?? (opts?.isEduVoice ? 'edu_quiz' : 'world_sfx');
  if (!isChannelAllowed(rt, ch)) return false;
  const buf = rt.entityBuffers.get(url);
  if (!buf) return false;
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, ch);
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = opts?.rate ?? 1.0;
  const gain = rt.ctx.createGain();
  const target = (opts?.gain ?? 1.0) * rt.sfxVol * getDuckFactor(rt);
  if (target <= 0.012) return false;
  gain.gain.setValueAtTime(Math.max(0.004, Math.min(1.15, target)), now);
  src.connect(gain);
  gain.connect(bus);
  const echoSend = (opts?.echoMix ?? 0) > 0 ? sendEcho(rt, gain, opts?.echoMix ?? 0, ch) : null;
  const trackEdu = Boolean(opts?.isEduVoice);
  if (trackEdu) rt.activeEduVoiceNodes.add(src);
  let released = false;
  const release = () => {
    if (released) return;
    released = true;
    if (trackEdu) rt.activeEduVoiceNodes.delete(src);
    try {
      src.disconnect();
      gain.disconnect();
      echoSend?.disconnect();
    } catch {
      // already disconnected
    }
  };
  src.onended = release;
  if (typeof window !== 'undefined') {
    const safeMs = Math.max(900, Math.round((buf.duration / Math.max(0.5, src.playbackRate.value)) * 1000) + 450);
    window.setTimeout(release, safeMs);
  }
  try {
    src.start(now);
    return true;
  } catch {
    release();
    return false;
  }
}

export function playWeaponBundleSlot(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  weaponId: string,
  slot: 'fire' | 'explosion' | 'impact',
  opts?: { gain?: number; rateMin?: number; rateMax?: number; echoMix?: number },
): boolean {
  const audio = getWeaponAudioUrls(weaponId);
  const url = audio?.[slot] ?? null;
  if (!url) return false;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return false;
  if (!isChannelAllowed(rt, 'world_sfx')) return false;
  const buf = rt.weaponBuffers.get(url);
  if (!buf) return false;
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, 'world_sfx');
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const rMin = opts?.rateMin ?? 0.96;
  const rMax = opts?.rateMax ?? 1.05;
  src.playbackRate.value = rMin + Math.random() * (rMax - rMin);
  const g = rt.ctx.createGain();
  const vol = (opts?.gain ?? 0.9) * (audio?.volume ?? 0.9) * rt.sfxVol * getDuckFactor(rt);
  if (vol <= 0.012) return false;
  g.gain.setValueAtTime(Math.max(0.004, Math.min(1.15, vol)), now);
  src.connect(g);
  g.connect(bus);
  const echoSend = (opts?.echoMix ?? 0.14) > 0 ? sendEcho(rt, g, opts?.echoMix ?? 0.14, 'world_sfx') : null;
  src.onended = () => {
    try {
      src.disconnect();
      g.disconnect();
      echoSend?.disconnect();
    } catch {
      // already disconnected
    }
  };
  try {
    src.start(now);
    return true;
  } catch {
    return false;
  }
}
