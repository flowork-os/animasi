import { resolveStepIntervalSec, resolveStepSoundProfile } from '../../sim/movementSounds.ts';
import type { AudioChannel } from '../../sim/audioSandbox.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getEngineDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';

export function tickMovementStep(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  assetId: string,
  speedAbs: number,
  maxSpeed: number,
  clockSec: number,
  channel: AudioChannel = 'movement_step',
): void {
  if (speedAbs < 0.35 || rt.muted || !isChannelAllowed(rt, channel)) return;
  const profile = resolveStepSoundProfile(assetId);
  if (!profile) return;
  const interval = resolveStepIntervalSec(profile, speedAbs, maxSpeed);
  const lastAt = rt.lastStepAtByAsset.get(assetId) ?? -99;
  if (clockSec - lastAt < interval) return;
  rt.lastStepAtByAsset.set(assetId, clockSec);
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, channel);
  const duck = channel === 'edu_quiz' ? getChimeDuckFactor(rt) : getEngineDuckFactor(rt);
  const stepIdx = (rt.stepSideToggle.get(assetId) ?? 0) + 1;
  rt.stepSideToggle.set(assetId, stepIdx);
  const pitchJitter = stepIdx % 2 === 0 ? 1.0 : 1.08;
  const speedBoost = 0.78 + Math.min(1, speedAbs / Math.max(3, maxSpeed)) * 0.35;

  const osc = rt.ctx.createOscillator();
  osc.type = profile.bodyType;
  osc.frequency.setValueAtTime(profile.bodyFreq * pitchJitter, now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, profile.bodyFreqEnd * pitchJitter), now + profile.bodyDurSec);
  const bodyG = rt.ctx.createGain();
  const bodyPeak = profile.bodyGain * speedBoost * rt.sfxVol * duck;
  bodyG.gain.setValueAtTime(0.001, now);
  bodyG.gain.linearRampToValueAtTime(bodyPeak, now + 0.006);
  bodyG.gain.exponentialRampToValueAtTime(0.001, now + profile.bodyDurSec + 0.015);
  osc.connect(bodyG);
  bodyG.connect(bus);
  osc.start(now);
  osc.stop(now + profile.bodyDurSec + 0.025);

  if (profile.accentFreq && profile.accentDurSec && profile.accentGain) {
    const aOsc = rt.ctx.createOscillator();
    aOsc.type = profile.accentType ?? 'sine';
    aOsc.frequency.setValueAtTime(profile.accentFreq * pitchJitter, now);
    aOsc.frequency.exponentialRampToValueAtTime(
      Math.max(20, (profile.accentFreqEnd ?? profile.accentFreq) * pitchJitter),
      now + profile.accentDurSec,
    );
    const aG = rt.ctx.createGain();
    const aPeak = profile.accentGain * speedBoost * rt.sfxVol * duck;
    aG.gain.setValueAtTime(0.001, now);
    aG.gain.linearRampToValueAtTime(aPeak, now + 0.005);
    aG.gain.exponentialRampToValueAtTime(0.001, now + profile.accentDurSec + 0.02);
    aOsc.connect(aG);
    aG.connect(bus);
    aOsc.start(now);
    aOsc.stop(now + profile.accentDurSec + 0.03);
  }

  if (rt.noiseBuffer && profile.noiseGain > 0.001) {
    const src = rt.ctx.createBufferSource();
    src.buffer = rt.noiseBuffer;
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = profile.noiseFreq * (0.94 + Math.random() * 0.14);
    filt.Q.value = profile.noiseQ;
    const nG = rt.ctx.createGain();
    const nPeak = profile.noiseGain * speedBoost * rt.sfxVol * duck;
    nG.gain.setValueAtTime(0.001, now);
    nG.gain.linearRampToValueAtTime(nPeak, now + 0.004);
    nG.gain.exponentialRampToValueAtTime(0.001, now + profile.noiseDurSec);
    src.connect(filt);
    filt.connect(nG);
    nG.connect(bus);
    src.start(now, Math.random() * 0.8, profile.noiseDurSec + 0.02);
  }

  if (profile.style === 'horse_gallop' && speedAbs > 2.2) {
    const d = Math.max(0.055, interval * 0.34);
    const hOsc = rt.ctx.createOscillator();
    hOsc.type = 'triangle';
    hOsc.frequency.setValueAtTime(profile.bodyFreq * 0.86, now + d);
    hOsc.frequency.exponentialRampToValueAtTime(98, now + d + 0.05);
    const hG = rt.ctx.createGain();
    hG.gain.setValueAtTime(0.001, now + d);
    hG.gain.linearRampToValueAtTime(bodyPeak * 0.68, now + d + 0.005);
    hG.gain.exponentialRampToValueAtTime(0.001, now + d + 0.055);
    hOsc.connect(hG);
    hG.connect(bus);
    hOsc.start(now + d);
    hOsc.stop(now + d + 0.065);
  }
}
