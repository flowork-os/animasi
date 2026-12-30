import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getDuckFactor, isChannelAllowed } from './sandboxAndGains.ts';
import { sendEcho, triggerNoiseBurst, triggerSubKick } from './dspPrimitives.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';

export function playImpact(rt: AudioRuntime, ensureReady: () => boolean, strength = 0.6, distanceScale = 1): void {
  if (!isChannelAllowed(rt, 'world_sfx')) return;
  const distScale = Math.max(0, Math.min(1, distanceScale));
  if (distScale <= 0.02) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const s = Math.max(0.25, Math.min(1, strength));
  const vol = s * distScale * rt.sfxVol * getDuckFactor(rt);
  triggerSubKick(rt, 155 * (0.9 + Math.random() * 0.2), 28, 0.24, Math.min(0.68, 0.56 * vol), 34);
  if (playSfxFromFolders(rt, ensureReady, ['kendaraan/benturan'], { gain: 0.78 * s * distScale, rateMin: 0.92, rateMax: 1.08, echoMix: 0.14 })) {
    return;
  }
  triggerNoiseBurst(rt, 'bandpass', 1100 + s * 600, 260, 1.0, 0.14, 0.38 * vol, 0.14, 24);
}

export function playGateDing(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/gerbang'], { gain: 0.76, rateMin: 0.96, rateMax: 1.04, echoMix: 0.16 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const notes = [587.33, 880];
  notes.forEach((freq, i) => {
    if (!rt.ctx || !rt.masterGain) return;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, now + i * 0.08);
    gain.gain.setValueAtTime(0.24 * rt.sfxVol * getChimeDuckFactor(rt), now + i * 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.4);
    osc.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.24);
    osc.start(now + i * 0.08);
    osc.stop(now + i * 0.08 + 0.42);
  });
}

export function playPop(rt: AudioRuntime): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(380, now);
  osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
  gain.gain.setValueAtTime(0.24 * rt.sfxVol * getDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
  osc.connect(gain);
  gain.connect(bus);
  osc.start(now);
  osc.stop(now + 0.12);
}

export function playBoing(rt: AudioRuntime): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190, now);
  osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);
  osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
  gain.gain.setValueAtTime(0.28 * rt.sfxVol * getDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(gain);
  gain.connect(bus);
  sendEcho(rt, gain, 0.2);
  osc.start(now);
  osc.stop(now + 0.32);
}

export function playTrampolineBoing(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/trampolin'], { gain: 0.85, rateMin: 0.95, rateMax: 1.08, echoMix: 0.18 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(125, now);
  osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
  osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
  osc.frequency.exponentialRampToValueAtTime(460, now + 0.42);
  gain.gain.setValueAtTime(0.38 * rt.sfxVol * getDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
  osc.connect(gain);
  gain.connect(bus);
  sendEcho(rt, gain, 0.24);
  osc.start(now);
  osc.stop(now + 0.48);
  triggerSubKick(rt, 120, 48, 0.18, 0.42 * rt.sfxVol * getDuckFactor(rt), 12);
}

export function playDominoClack(rt: AudioRuntime, ensureReady: () => boolean, chainStep = 0): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const semitoneRate = Math.min(1.5, Math.pow(2, Math.min(12, Math.max(0, chainStep)) / 24));
  if (playSfxFromFolders(rt, ensureReady, ['dunia/domino'], { gain: 0.72, rateMin: semitoneRate * 0.97, rateMax: semitoneRate * 1.03, echoMix: 0.12 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  const semitones = Math.min(18, Math.max(0, chainStep));
  const baseFreq = 320 * Math.pow(2, semitones / 12);
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(baseFreq * 1.45, now);
  osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.06);
  gain.gain.setValueAtTime(0.3 * rt.sfxVol * getDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  osc.connect(gain);
  gain.connect(bus);
  sendEcho(rt, gain, 0.18);
  osc.start(now);
  osc.stop(now + 0.17);
}

export function playSwingGateWhoosh(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/gerbang'], { gain: 0.65, rateMin: 0.9, rateMax: 1.08, echoMix: 0.14 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(280, now);
  osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);
  gain.gain.setValueAtTime(0.12 * rt.sfxVol * getDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
  osc.connect(gain);
  gain.connect(rt.masterGain);
  osc.start(now);
  osc.stop(now + 0.32);
}

export function playFoamWashBubbles(rt: AudioRuntime): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const notes = [523, 659, 784, 1046];
  notes.forEach((freq, i) => {
    if (!rt.ctx || !rt.masterGain) return;
    const t = now + i * 0.07;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 0.8, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.09);
    gain.gain.setValueAtTime(0.11 * rt.sfxVol * getDuckFactor(rt), t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    osc.connect(gain);
    gain.connect(rt.masterGain);
    osc.start(t);
    osc.stop(t + 0.2);
  });
}

export function playUiClick(rt: AudioRuntime): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'sine';
  osc.frequency.value = 540;
  gain.gain.setValueAtTime(0.045 * rt.sfxVol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(rt.masterGain);
  osc.start(now);
  osc.stop(now + 0.065);
}

export function tickTurnSignal(rt: AudioRuntime, active: boolean, elapsedSec: number): void {
  if (!active || !rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  if (elapsedSec - rt.lastTickTime >= 0.45) {
    rt.lastTickTime = elapsedSec;
    const now = rt.ctx.currentTime;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 780;
    gain.gain.setValueAtTime(0.018 * rt.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
    osc.connect(gain);
    gain.connect(rt.masterGain);
    osc.start(now);
    osc.stop(now + 0.03);
  }
}
