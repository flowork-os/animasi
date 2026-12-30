import { isChannelAllowedInScope, type AudioChannel, type AudioSandboxScope } from '../../sim/audioSandbox.ts';
import { isModeAudioChannelAllowed, type ModeAudioPolicy } from '../../sim/modeSandbox.ts';
import type { AudioRuntime } from './runtime.ts';
import { clearAllSandboxTimers, clearChannelTimers, stopEduVoices } from './sandboxAndGains.ts';

/**
 * Switches the active Audio Sandbox scope.
 * Immediately snaps blocked channel sub-bus GainNodes to 0 (hard silence in ~12ms)
 * and cancels all pending delayed timers on blocked channels so ZERO audio leaks across modes.
 */
export function setSandboxScope(
  rt: AudioRuntime,
  scope: AudioSandboxScope,
  setHorn: (on: boolean) => void,
): void {
  const prev = rt.sandboxScope;
  rt.activeAudioPolicy = null;
  rt.sandboxScope = scope;
  const now = rt.ctx?.currentTime ?? 0;

  const applyBus = (bus: GainNode | null, ch: AudioChannel) => {
    const allowed = isChannelAllowedInScope(scope, ch);
    if (!allowed) {
      clearChannelTimers(rt, ch);
    }
    if (bus && rt.ctx) {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(allowed ? 1 : 0, now, allowed ? 0.018 : 0.012);
    }
  };

  applyBus(rt.engineBus, 'engine');
  applyBus(rt.sirenBus, 'siren');
  applyBus(rt.vocalBus, 'vocal_reaction');
  applyBus(rt.worldSfxBus, 'world_sfx');
  applyBus(rt.stepBus, 'movement_step');
  applyBus(rt.eduBus, 'edu_quiz');

  if (!isChannelAllowedInScope(scope, 'engine') && rt.ctx) {
    rt.engineGain?.gain.setTargetAtTime(0, now, 0.015);
    rt.engineWhineGain?.gain.setTargetAtTime(0, now, 0.015);
    rt.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.015);
    rt.prevEngineSpeedAbs = 0;
  }
  if (prev !== scope && !isChannelAllowedInScope(scope, 'edu_quiz')) {
    stopEduVoices(rt);
  }
  if (prev !== scope && (scope === 'paused' || scope === 'editor')) {
    setHorn(false);
  }
}

/**
 * Enforces a data-driven JSON `ModeAudioPolicy` directly at the Web Audio sub-bus level,
 * including silencing ambient wind (`ambientGain`) whenever `ambientWind` is false.
 */
export function applyModeAudioPolicy(
  rt: AudioRuntime,
  policy: ModeAudioPolicy,
  stopRealEngineLoop: (immediate?: boolean) => void,
  setHorn: (on: boolean) => void,
): void {
  const prevEdu = rt.activeAudioPolicy?.eduQuiz ?? isChannelAllowedInScope(rt.sandboxScope, 'edu_quiz');
  rt.activeAudioPolicy = policy;
  rt.ambientAllowed = Boolean(policy.ambientWind);
  const now = rt.ctx?.currentTime ?? 0;

  const prevPolicy = rt.activeAudioPolicy;
  const applyBus = (bus: GainNode | null, ch: AudioChannel) => {
    const allowed = isModeAudioChannelAllowed(policy, ch);
    const prevAllowed = prevPolicy ? isModeAudioChannelAllowed(prevPolicy, ch) : !allowed;
    if (!allowed && prevAllowed) {
      clearChannelTimers(rt, ch);
    }
    const target = allowed ? 1 : 0;
    if (bus && rt.ctx && (prevAllowed !== allowed || Math.abs(bus.gain.value - target) > 0.02)) {
      bus.gain.cancelScheduledValues(now);
      bus.gain.setTargetAtTime(target, now, allowed ? 0.018 : 0.012);
    }
  };

  applyBus(rt.engineBus, 'engine');
  applyBus(rt.sirenBus, 'siren');
  applyBus(rt.vocalBus, 'vocal_reaction');
  applyBus(rt.worldSfxBus, 'world_sfx');
  applyBus(rt.stepBus, 'movement_step');
  applyBus(rt.eduBus, 'edu_quiz');

  if (rt.ambientGain && rt.ctx) {
    const targetAmbient = rt.ambientAllowed ? rt.ambientVol * 0.09 : 0;
    if (!prevPolicy || Boolean(prevPolicy.ambientWind) !== rt.ambientAllowed || Math.abs(rt.ambientGain.gain.value - targetAmbient) > 0.005) {
      rt.ambientGain.gain.cancelScheduledValues(now);
      rt.ambientGain.gain.setTargetAtTime(targetAmbient, now, 0.04);
    }
  }

  if (!policy.engine) {
    if (rt.ctx) {
      rt.engineGain?.gain.setTargetAtTime(0, now, 0.012);
      rt.engineWhineGain?.gain.setTargetAtTime(0, now, 0.012);
      rt.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.012);
    }
    stopRealEngineLoop(false);
    rt.prevEngineSpeedAbs = 0;
    setHorn(false);
  }
  if (prevEdu && !policy.eduQuiz) {
    stopEduVoices(rt);
  }
}

/**
 * Hard-flushes every transient sound, pending timer, engine synth gain, horn,
 * siren/footstep cooldown cache, and edu voice on Exclusive Mode transitions.
 */
export function flushAllTransientAudio(
  rt: AudioRuntime,
  stopRealEngineLoop: (immediate?: boolean) => void,
  setHorn: (on: boolean) => void,
): void {
  clearAllSandboxTimers(rt);
  stopEduVoices(rt);
  setHorn(false);
  const now = rt.ctx?.currentTime ?? 0;
  if (rt.ctx) {
    rt.engineGain?.gain.cancelScheduledValues(now);
    rt.engineGain?.gain.setTargetAtTime(0, now, 0.01);
    rt.engineWhineGain?.gain.cancelScheduledValues(now);
    rt.engineWhineGain?.gain.setTargetAtTime(0, now, 0.01);
    rt.engineNoiseGain?.gain.cancelScheduledValues(now);
    rt.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.01);
  }
  stopRealEngineLoop(true);
  rt.prevEngineSpeedAbs = 0;
  rt.lastEnginePulseAt = 0;
  rt.lastAirBrakeAt = 0;
  rt.lastTrailerRattleAt = 0;
  rt.lastMovingSirenAt.clear();
  rt.lastStepAtByAsset.clear();
  rt.stepSideToggle.clear();
  rt.lastVocalAtByKind = {};
}
