import type { AudioChannel } from '../../sim/audioSandbox.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';

export function getDriveCurve(rt: AudioRuntime, amount: number): Float32Array<ArrayBuffer> {
  const key = Math.max(0, Math.round(amount));
  const existing = rt.driveCurves.get(key);
  if (existing) return existing;
  const samples = 1024;
  const curve = new Float32Array(new ArrayBuffer(samples * 4));
  const k = Math.max(1, key);
  for (let i = 0; i < samples; i++) {
    const x = (i * 2) / samples - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  rt.driveCurves.set(key, curve);
  return curve;
}

export function sendEcho(
  rt: AudioRuntime,
  source: AudioNode,
  mix: number,
  channel: AudioChannel = 'ui',
): GainNode | null {
  if (!rt.ctx || !rt.echoInput || mix <= 0.01) return null;
  if (!isChannelAllowed(rt, channel)) return null;
  const send = rt.ctx.createGain();
  send.gain.value = Math.min(0.9, mix);
  source.connect(send);
  send.connect(rt.echoInput);
  return send;
}

export function getNoiseBuffer(rt: AudioRuntime): AudioBuffer | null {
  if (!rt.ctx) return null;
  if (!rt.noiseBuffer) {
    const nLen = Math.floor(rt.ctx.sampleRate * 1.5);
    rt.noiseBuffer = rt.ctx.createBuffer(1, nLen, rt.ctx.sampleRate);
    const ch = rt.noiseBuffer.getChannelData(0);
    for (let i = 0; i < nLen; i++) {
      ch[i] = Math.random() * 2 - 1;
    }
  }
  return rt.noiseBuffer;
}

export function triggerSubKick(
  rt: AudioRuntime,
  startHz: number,
  endHz: number,
  durSec: number,
  peakGain: number,
  driveAmount = 22,
): void {
  if (!rt.ctx || !rt.masterGain || !isChannelAllowed(rt, 'world_sfx')) return;
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, 'world_sfx');
  const osc = rt.ctx.createOscillator();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(Math.max(30, startHz), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + Math.max(0.04, durSec * 0.85));
  const gain = rt.ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
  if (driveAmount > 0) {
    const shaper = rt.ctx.createWaveShaper();
    shaper.curve = getDriveCurve(rt, driveAmount);
    shaper.oversample = '2x';
    osc.connect(shaper);
    shaper.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(bus);
  osc.start(now);
  osc.stop(now + durSec + 0.03);
}

export function triggerNoiseBurst(
  rt: AudioRuntime,
  filterType: BiquadFilterType,
  startHz: number,
  endHz: number,
  q: number,
  durSec: number,
  peakGain: number,
  echoMix = 0,
  driveAmount = 0,
): void {
  if (!rt.ctx || !rt.masterGain) return;
  const buf = getNoiseBuffer(rt);
  if (!buf) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const maxOffset = Math.max(0, buf.duration - durSec - 0.05);
  const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
  const filter = rt.ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(Math.max(40, startHz), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + Math.max(0.03, durSec));
  filter.Q.value = q;
  const gain = rt.ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(peakGain, now + 0.005);
  gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
  src.connect(filter);
  if (driveAmount > 0) {
    const shaper = rt.ctx.createWaveShaper();
    shaper.curve = getDriveCurve(rt, driveAmount);
    shaper.oversample = '2x';
    filter.connect(shaper);
    shaper.connect(gain);
  } else {
    filter.connect(gain);
  }
  gain.connect(bus);
  if (echoMix > 0) sendEcho(rt, gain, echoMix);
  src.start(now, offset, durSec + 0.03);
}

export function playEduChime(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  freq: number,
  gainScale = 1,
): void {
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const vol = 0.34 * gainScale * rt.sfxVol * getChimeDuckFactor(rt);

  const osc = rt.ctx.createOscillator();
  const overtone = rt.ctx.createOscillator();
  const sparkle = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  const overGain = rt.ctx.createGain();
  const sparkGain = rt.ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, now);
  overtone.type = 'triangle';
  overtone.frequency.setValueAtTime(freq * 2, now);
  overGain.gain.value = 0.55;
  sparkle.type = 'sine';
  sparkle.frequency.setValueAtTime(freq * 3, now);
  sparkGain.gain.value = 0.25;

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

  osc.connect(gain);
  overtone.connect(overGain);
  overGain.connect(gain);
  sparkle.connect(sparkGain);
  sparkGain.connect(gain);
  gain.connect(bus);
  sendEcho(rt, gain, 0.28);

  osc.start(now);
  overtone.start(now);
  sparkle.start(now);
  osc.stop(now + 0.52);
  overtone.stop(now + 0.52);
  sparkle.stop(now + 0.52);

  triggerSubKick(
    rt,
    Math.min(260, freq * 0.55),
    Math.max(70, freq * 0.22),
    0.14,
    0.24 * rt.sfxVol * getChimeDuckFactor(rt),
    0,
  );
}
