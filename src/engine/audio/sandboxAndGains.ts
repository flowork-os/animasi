import { clampVolumeUnit, computeIndependentBusGains } from '../../sim/musicLibrary.ts';
import { computeDuckFactors } from '../../sim/battleVoices.ts';
import { isChannelAllowedInScope, type AudioChannel, type AudioSandboxScope } from '../../sim/audioSandbox.ts';
import { isModeAudioChannelAllowed, type ModeAudioPolicy } from '../../sim/modeSandbox.ts';
import type { AudioRuntime } from './runtime.ts';

export function isSpeechDucking(rt: AudioRuntime): boolean {
  return rt.autoDucking && performance.now() < rt.speechDuckUntil;
}

export function getDuckFactor(rt: AudioRuntime): number {
  return computeDuckFactors({
    autoDucking: rt.autoDucking,
    musicPlaying: rt.musicPlaying,
    speechDucking: isSpeechDucking(rt),
  }).sfx;
}

export function getEngineDuckFactor(rt: AudioRuntime): number {
  return computeDuckFactors({
    autoDucking: rt.autoDucking,
    musicPlaying: rt.musicPlaying,
    speechDucking: isSpeechDucking(rt),
  }).engine;
}

export function getChimeDuckFactor(rt: AudioRuntime): number {
  return computeDuckFactors({
    autoDucking: rt.autoDucking,
    musicPlaying: rt.musicPlaying,
    speechDucking: isSpeechDucking(rt),
  }).chime;
}

export function applyMusicDuckVolume(rt: AudioRuntime): void {
  const { musicGain } = computeIndependentBusGains({
    muted: rt.muted,
    gameVolume: rt.masterVol,
    musicVolume: rt.musicVol,
    speechDucking: isSpeechDucking(rt),
  });
  const effective = clampVolumeUnit(musicGain * rt.musicFade);
  const boundToCurrentCtx = Boolean(rt.musicEl && rt.musicSourceMap.get(rt.musicEl)?.ctx === rt.ctx);
  if (rt.musicBus && rt.ctx) {
    if (Math.abs(rt.lastAppliedMusicGain - effective) > 0.001) {
      rt.lastAppliedMusicGain = effective;
      rt.musicBus.gain.setTargetAtTime(effective, rt.ctx.currentTime, 0.03);
    }
  }
  if (boundToCurrentCtx && rt.musicEl) {
    if (rt.musicEl.volume !== 1) rt.musicEl.volume = 1;
    return;
  }
  if (rt.musicEl && !rt.musicSourceMap.has(rt.musicEl)) {
    if (Math.abs(rt.musicEl.volume - effective) > 0.001) {
      rt.musicEl.volume = effective;
    }
  }
}

export function syncBusGains(rt: AudioRuntime): void {
  const { gameGain } = computeIndependentBusGains({
    muted: rt.muted,
    gameVolume: rt.masterVol,
    musicVolume: rt.musicVol,
    speechDucking: isSpeechDucking(rt),
  });
  if (rt.masterGain && rt.ctx) {
    if (Math.abs(rt.lastAppliedMasterGain - gameGain) > 0.001) {
      rt.lastAppliedMasterGain = gameGain;
      rt.masterGain.gain.setTargetAtTime(gameGain, rt.ctx.currentTime, 0.04);
    }
  }
  applyMusicDuckVolume(rt);
}

export function scheduleSpeechDuck(rt: AudioRuntime, durationMs: number): void {
  rt.speechDuckUntil = performance.now() + durationMs;
  if (rt.speechDuckTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(rt.speechDuckTimer);
    rt.speechDuckTimer = null;
  }
  if (typeof window !== 'undefined') {
    rt.speechDuckTimer = window.setTimeout(() => {
      rt.speechDuckTimer = null;
      if (performance.now() >= rt.speechDuckUntil) {
        rt.speechDuckUntil = 0;
        syncBusGains(rt);
      }
    }, durationMs + 60);
  }
  applyMusicDuckVolume(rt);
}

export function setMuted(rt: AudioRuntime, muted: boolean): void {
  rt.muted = muted;
  syncBusGains(rt);
  if (rt.musicEl && !rt.musicSourceMap.has(rt.musicEl)) {
    rt.musicEl.muted = muted;
  }
}

export function setVolumes(
  rt: AudioRuntime,
  opts: { master?: number; engine?: number; sfx?: number; ambient?: number; music?: number },
): void {
  if (opts.engine !== undefined) rt.engineVol = opts.engine;
  if (opts.sfx !== undefined) rt.sfxVol = opts.sfx;
  if (opts.ambient !== undefined) {
    rt.ambientVol = opts.ambient;
    if (rt.ambientGain && rt.ctx) {
      const target = rt.ambientAllowed ? rt.ambientVol * 0.09 : 0;
      rt.ambientGain.gain.setTargetAtTime(target, rt.ctx.currentTime, 0.08);
    }
  }
  if (opts.music !== undefined) rt.musicVol = clampVolumeUnit(opts.music);
  if (opts.master !== undefined) rt.masterVol = clampVolumeUnit(opts.master);
  syncBusGains(rt);
}

export function setMusicFade(rt: AudioRuntime, fade: number): void {
  rt.musicFade = clampVolumeUnit(fade);
  applyMusicDuckVolume(rt);
}

export function getChannelBus(rt: AudioRuntime, channel: AudioChannel): AudioNode {
  switch (channel) {
    case 'engine':
      return rt.engineBus ?? rt.masterGain!;
    case 'siren':
      return rt.sirenBus ?? rt.sfxGainNode ?? rt.masterGain!;
    case 'vocal_reaction':
      return rt.vocalBus ?? rt.sfxGainNode ?? rt.masterGain!;
    case 'movement_step':
      return rt.stepBus ?? rt.sfxGainNode ?? rt.masterGain!;
    case 'edu_quiz':
      return rt.eduBus ?? rt.sfxGainNode ?? rt.masterGain!;
    case 'world_sfx':
      return rt.worldSfxBus ?? rt.sfxGainNode ?? rt.masterGain!;
    case 'music':
      return rt.musicBus ?? rt.limiter ?? rt.masterGain!;
    case 'ui':
      return rt.sfxGainNode ?? rt.masterGain!;
  }
}

export function isChannelAllowed(rt: AudioRuntime, channel: AudioChannel): boolean {
  if (rt.activeAudioPolicy) {
    return isModeAudioChannelAllowed(rt.activeAudioPolicy, channel);
  }
  return isChannelAllowedInScope(rt.sandboxScope, channel);
}

export function scheduleScopedTimer(
  rt: AudioRuntime,
  channel: AudioChannel,
  fn: () => void,
  delayMs: number,
): void {
  if (typeof window === 'undefined') return;
  const id = window.setTimeout(() => {
    const list = rt.sandboxTimers.get(channel);
    if (list) {
      const idx = list.indexOf(id);
      if (idx >= 0) list.splice(idx, 1);
    }
    if (!isChannelAllowed(rt, channel)) return;
    fn();
  }, delayMs);
  const list = rt.sandboxTimers.get(channel) ?? [];
  list.push(id);
  rt.sandboxTimers.set(channel, list);
}

export function clearChannelTimers(rt: AudioRuntime, channel: AudioChannel): void {
  const list = rt.sandboxTimers.get(channel);
  if (!list || list.length === 0) return;
  if (typeof window !== 'undefined') {
    for (const id of list) {
      window.clearTimeout(id);
    }
  }
  rt.sandboxTimers.set(channel, []);
}

export function clearAllSandboxTimers(rt: AudioRuntime): void {
  if (typeof window !== 'undefined') {
    for (const list of rt.sandboxTimers.values()) {
      for (const id of list) {
        window.clearTimeout(id);
      }
    }
  }
  rt.sandboxTimers.clear();
}

export function stopEduVoices(rt: AudioRuntime): void {
  for (const node of rt.activeEduVoiceNodes) {
    try {
      node.stop();
      node.disconnect();
    } catch {
      // already stopped
    }
  }
  rt.activeEduVoiceNodes.clear();
}

export function stopGuessSoundAudio(rt: AudioRuntime): void {
  clearChannelTimers(rt, 'edu_quiz');
  stopEduVoices(rt);
}

export type { AudioSandboxScope, ModeAudioPolicy };
