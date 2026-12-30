import { shouldTriggerCooldown, type VocalReactionKind } from '../../sim/battleVoices.ts';
import type { AudioRuntime } from './runtime.ts';
import { getDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { sendEcho, triggerNoiseBurst, triggerSubKick } from './dspPrimitives.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';

export function playCrash(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  triggerVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void,
  strength = 0.7,
  distanceScale = 1,
): void {
  if (!isChannelAllowed(rt, 'world_sfx')) return;
  const distScale = Math.max(0, Math.min(1, distanceScale));
  if (distScale <= 0.02) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  if (!shouldTriggerCooldown(rt.lastCrashAt, now, 0.14)) return;
  rt.lastCrashAt = now;
  const s = Math.max(0.25, Math.min(1, strength));
  const vol = s * distScale * rt.sfxVol * getDuckFactor(rt);
  triggerSubKick(rt, 125, 24, 0.34, 0.72 * vol, 44);
  const isHeavyVehicle = rt.currentClass === 'truck' || rt.currentClass === 'tractor';
  const crashFolders = isHeavyVehicle
    ? ['kendaraan/tabrakan_truk', 'kendaraan/tabrakan_mobil']
    : ['kendaraan/tabrakan_mobil'];
  const playedFolderCrash = playSfxFromFolders(rt, ensureReady, crashFolders, {
    gain: Math.min(1.0, (0.88 * s + 0.12) * distScale),
    rateMin: 0.92,
    rateMax: 1.06,
    echoMix: 0.18,
  });
  if (!playedFolderCrash) {
    triggerNoiseBurst(rt, 'bandpass', 980 + s * 650, 210, 0.9, 0.28, 0.56 * vol, 0.22, 36);
    triggerNoiseBurst(rt, 'highpass', 2600, 900, 0.8, 0.1, 0.3 * vol, 0.12, 0);
  }
  if (s >= 0.55 && distScale >= 0.35 && shouldTriggerCooldown(rt.lastAutoCrashReactAt, now, 2.1)) {
    rt.lastAutoCrashReactAt = now;
    triggerVocal(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: Math.min(1, (s + 0.12) * distScale) });
  }
}

export function playFireCrackle(rt: AudioRuntime): void {
  if (!isChannelAllowed(rt, 'world_sfx')) return;
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(190 + Math.random() * 240, now);
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.055);
  gain.gain.setValueAtTime(0.04 * rt.sfxVol, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
  osc.connect(gain);
  gain.connect(getChannelBus(rt, 'world_sfx'));
  osc.start(now);
  osc.stop(now + 0.065);
}

export function playWaterSpray(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  if (!shouldTriggerCooldown(rt.lastWaterSfxAt, now, 0.16)) return;
  rt.lastWaterSfxAt = now;
  if (playSfxFromFolders(rt, ensureReady, ['kendaraan/semprot_air'], { gain: 0.62, rateMin: 0.95, rateMax: 1.08, echoMix: 0.12 })) {
    return;
  }
  const bufLen = Math.floor(rt.ctx.sampleRate * 0.18);
  const buf = rt.ctx.createBuffer(1, bufLen, rt.ctx.sampleRate);
  const ch = buf.getChannelData(0);
  for (let i = 0; i < bufLen; i++) {
    ch[i] = (Math.random() * 2 - 1) * 0.85;
  }
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const filter = rt.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1650 + Math.random() * 350, now);
  filter.Q.value = 0.85;
  const gain = rt.ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(0.06 * rt.sfxVol * getDuckFactor(rt), now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(rt.sfxGainNode ?? rt.masterGain);
  src.start(now);
}

export function playThunder(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/petir'], { gain: 0.96, rateMin: 0.9, rateMax: 1.05, echoMix: 0.34 })) {
    return;
  }
  const vol = rt.sfxVol * getDuckFactor(rt);
  triggerSubKick(rt, 92, 22, 1.1, 0.72 * vol, 32);
  triggerNoiseBurst(rt, 'highpass', 1400, 320, 0.7, 0.22, 0.44 * vol, 0.34, 24);
  triggerNoiseBurst(rt, 'lowpass', 320, 48, 0.8, 1.35, 0.65 * vol, 0.4, 28);
}

export function playFireworkBurst(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/kembang_api'], { gain: 0.9, rateMin: 0.94, rateMax: 1.06, echoMix: 0.26 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const vol = rt.sfxVol * getDuckFactor(rt);
  triggerSubKick(rt, 165, 32, 0.46, 0.72 * vol, 36);
  triggerNoiseBurst(rt, 'highpass', 1500, 420, 0.8, 0.24, 0.48 * vol, 0.34, 18);

  const sparkleNotes = [1046.5, 1318.5, 1567.98, 1760, 2093];
  sparkleNotes.forEach((f, idx) => {
    if (!rt.ctx || !rt.masterGain) return;
    const t = now + 0.04 + idx * 0.055;
    const s = rt.ctx.createOscillator();
    const sg = rt.ctx.createGain();
    s.type = 'triangle';
    s.frequency.setValueAtTime(f + Math.random() * 90, t);
    sg.gain.setValueAtTime(0.001, t);
    sg.gain.linearRampToValueAtTime(0.2 * vol, t + 0.01);
    sg.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
    s.connect(sg);
    sg.connect(bus);
    sendEcho(rt, sg, 0.3);
    s.start(t);
    s.stop(t + 0.36);
  });
}
