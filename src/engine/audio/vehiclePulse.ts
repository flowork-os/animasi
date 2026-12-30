import type { AudioChannel } from '../../sim/audioSandbox.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getEngineDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';

export function playVehiclePulse(
  rt: AudioRuntime,
  kind: string,
  speedRatio: number,
  assetId: string | null,
  channel: AudioChannel = 'engine',
): void {
  if (!rt.ctx || !rt.masterGain || !rt.noiseBuffer || rt.muted || !isChannelAllowed(rt, channel)) return;
  const bus = getChannelBus(rt, channel);
  const now = rt.ctx.currentTime;
  const duck = channel === 'edu_quiz' ? getChimeDuckFactor(rt) : getEngineDuckFactor(rt);

  if (kind === 'tracks') {
    const src = rt.ctx.createBufferSource();
    src.buffer = rt.noiseBuffer;
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = 760 + Math.random() * 280;
    filt.Q.value = 3.2;
    const g = rt.ctx.createGain();
    const peak = (0.045 + speedRatio * 0.055) * rt.engineVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.006);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.8, 0.07);
  } else if (kind === 'rotor') {
    const osc = rt.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(68 + speedRatio * 20, now);
    osc.frequency.exponentialRampToValueAtTime(36, now + 0.085);
    const g = rt.ctx.createGain();
    const peak = (0.095 + speedRatio * 0.08) * rt.engineVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
    osc.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (kind === 'chug') {
    const isProp = assetId === 'prop_plane';
    const osc = rt.ctx.createOscillator();
    osc.type = isProp ? 'sawtooth' : 'square';
    const startHz = isProp ? 95 + speedRatio * 48 : 54 + speedRatio * 28;
    osc.frequency.setValueAtTime(startHz, now);
    osc.frequency.exponentialRampToValueAtTime(startHz * 0.55, now + (isProp ? 0.045 : 0.075));
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'lowpass';
    filt.frequency.value = isProp ? 460 : 210;
    const g = rt.ctx.createGain();
    const peak = (isProp ? 0.042 : 0.065) * rt.engineVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isProp ? 0.05 : 0.085));
    osc.connect(filt);
    filt.connect(g);
    g.connect(bus);
    osc.start(now);
    osc.stop(now + 0.1);
  } else if (kind === 'boat_wake') {
    const src = rt.ctx.createBufferSource();
    src.buffer = rt.noiseBuffer;
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.setValueAtTime(420 + speedRatio * 340, now);
    filt.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    filt.Q.value = 0.7;
    const g = rt.ctx.createGain();
    const peak = (0.048 + speedRatio * 0.055) * rt.engineVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.6, 0.38);
  } else if (kind === 'exhaust_crackle' && speedRatio > 0.32 && Math.random() < 0.45) {
    const src = rt.ctx.createBufferSource();
    src.buffer = rt.noiseBuffer;
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = assetId === 'gank_motor' ? 1150 : 640 + Math.random() * 340;
    filt.Q.value = 2.1;
    const g = rt.ctx.createGain();
    const peak = (0.038 + speedRatio * 0.03) * rt.engineVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.8, 0.06);
  } else if (kind === 'air_brake') {
    const src = rt.ctx.createBufferSource();
    src.buffer = rt.noiseBuffer;
    const filt = rt.ctx.createBiquadFilter();
    filt.type = 'highpass';
    filt.frequency.value = 1800;
    const g = rt.ctx.createGain();
    const peak = 0.065 * rt.sfxVol * duck;
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.02);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.5, 0.38);
  }
}
