import { resolveVehicleMovementSound } from '../../sim/movementSounds.ts';
import type { AudioChannel } from '../../sim/audioSandbox.ts';
import { hasEntityBundle } from '../../entities/loader.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { getDriveCurve, sendEcho } from './dspPrimitives.ts';
import { playEntitySlotAudio, playSfxFromFolders } from './sfxPlayback.ts';

export function playSirenPulse(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  kind: 'police_car' | 'fire_truck' | 'ambulance' = 'police_car',
  intensity = 1,
  channel: AudioChannel = 'siren',
): void {
  if (!isChannelAllowed(rt, channel)) return;
  if (intensity <= 0.015) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  if (
    channel === 'siren' &&
    playSfxFromFolders(rt, ensureReady, ['kendaraan/sirene'], {
      gain: 0.68 * intensity,
      rateMin: 0.96,
      rateMax: 1.04,
      echoMix: 0.14,
      channel: 'siren',
    })
  ) {
    return;
  }
  const profile = resolveVehicleMovementSound(kind, kind === 'fire_truck' ? 'truck' : 'sedan');
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, channel);
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  const lo = profile.sirenLoHz ?? 620;
  const hi = profile.sirenHiHz ?? 880;
  const peak = 0.065 * intensity * rt.sfxVol * (channel === 'edu_quiz' ? getChimeDuckFactor(rt) : getDuckFactor(rt));

  if (profile.sirenStyle === 'hilo') {
    osc.type = 'sine';
    osc.frequency.setValueAtTime(hi, now);
    osc.frequency.setValueAtTime(lo, now + 0.28);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.03);
    gain.gain.setValueAtTime(peak, now + 0.52);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
    osc.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.18, channel);
    osc.start(now);
    osc.stop(now + 0.65);
  } else if (profile.sirenStyle === 'yelp') {
    osc.type = 'sawtooth';
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1850;
    osc.frequency.setValueAtTime(lo, now);
    osc.frequency.linearRampToValueAtTime(hi, now + 0.14);
    osc.frequency.linearRampToValueAtTime(lo, now + 0.28);
    osc.frequency.linearRampToValueAtTime(hi, now + 0.42);
    osc.frequency.linearRampToValueAtTime(lo, now + 0.56);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak * 0.78, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
    osc.connect(filt);
    filt.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.16, channel);
    osc.start(now);
    osc.stop(now + 0.62);
  } else {
    osc.type = 'triangle';
    const osc2 = rt.ctx.createOscillator();
    osc2.type = 'sawtooth';
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = 1280;
    osc.frequency.setValueAtTime(lo, now);
    osc.frequency.linearRampToValueAtTime(hi, now + 0.34);
    osc.frequency.linearRampToValueAtTime(lo, now + 0.7);
    osc2.frequency.setValueAtTime(lo * 0.5, now);
    osc2.frequency.linearRampToValueAtTime(hi * 0.5, now + 0.34);
    osc2.frequency.linearRampToValueAtTime(lo * 0.5, now + 0.7);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peak * 0.9, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
    osc.connect(filt);
    osc2.connect(filt);
    filt.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.22, channel);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 0.78);
    osc2.stop(now + 0.78);
  }
}

export function tickMovingSiren(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  kind: 'police_car' | 'fire_truck' | 'ambulance',
  clockSec: number,
  urgent = false,
  distanceScale = 1,
): void {
  if (!isChannelAllowed(rt, 'siren')) return;
  const distScale = Math.max(0, Math.min(1, distanceScale));
  if (distScale <= 0.02) return;
  const minInterval = urgent ? 2.5 : 3.4;
  const lastAt = rt.lastMovingSirenAt.get(kind) ?? -99;
  if (clockSec - lastAt < minInterval) return;
  rt.lastMovingSirenAt.set(kind, clockSec);
  const gainBase = (urgent ? 0.85 : 0.62) * distScale;
  if (hasEntityBundle(kind)) {
    playEntitySlotAudio(rt, ensureReady, kind, 'siren', {
      gain: gainBase,
      rate: 1.0,
      echoMix: 0.06,
      channel: 'siren',
    });
    return;
  }
  if (
    playSfxFromFolders(rt, ensureReady, [`kendaraan_sfx/${kind}`], {
      gain: gainBase,
      rateMin: 1.0,
      rateMax: 1.0,
      echoMix: 0.06,
      channel: 'siren',
    })
  ) {
    return;
  }
  playSirenPulse(rt, ensureReady, kind, (urgent ? 1.0 : 0.72) * distScale);
}

export function setHorn(
  rt: AudioRuntime,
  unlock: () => void,
  on: boolean,
): void {
  if (on) {
    unlock();
    if (!rt.ctx || !rt.masterGain || rt.hornOsc) return;
    const bus = rt.sfxGainNode ?? rt.masterGain;
    const osc = rt.ctx.createOscillator();
    const osc2 = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    const isHeavy = rt.currentClass === 'truck' || rt.currentClass === 'tractor';
    osc.type = isHeavy ? 'sawtooth' : 'square';
    osc2.type = isHeavy ? 'sawtooth' : 'triangle';
    osc.frequency.value = isHeavy ? 174 : 392;
    osc2.frequency.value = isHeavy ? 218 : 493.88;
    const filter = rt.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = isHeavy ? 960 : 1850;
    const shaper = rt.ctx.createWaveShaper();
    shaper.curve = getDriveCurve(rt, isHeavy ? 26 : 14);
    gain.gain.value = 0.28 * rt.sfxVol;
    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(shaper);
    shaper.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.24);
    osc.start();
    osc2.start();
    rt.hornOsc = osc;
    rt.hornGain = gain;
    (osc as unknown as { _pair?: OscillatorNode })._pair = osc2;
  } else if (rt.hornOsc && rt.hornGain && rt.ctx) {
    try {
      const pair = (rt.hornOsc as unknown as { _pair?: OscillatorNode })._pair;
      rt.hornGain.gain.setTargetAtTime(0, rt.ctx.currentTime, 0.02);
      rt.hornOsc.stop(rt.ctx.currentTime + 0.08);
      pair?.stop(rt.ctx.currentTime + 0.08);
    } catch {
      // ignore
    }
    rt.hornOsc = null;
    rt.hornGain = null;
  }
}
