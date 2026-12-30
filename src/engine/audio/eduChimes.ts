import { getNumberNoteFreq } from '../../sim/edu.ts';
import type { VocalReactionKind } from '../../sim/battleVoices.ts';
import type { AudioRuntime } from './runtime.ts';
import { getChimeDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { sendEcho } from './dspPrimitives.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';
import { playEduCue, playEduSequence, speakEdu, stopEduVoice } from './eduSpeech.ts';
import { playColoredVehicleVoice } from './eduAnnouncements.ts';

export function playTunnelWashChime(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (rt.muted || !ensureReady() || !rt.ctx || !rt.masterGain) return;
  if (playSfxFromFolders(rt, ensureReady, ['dunia/cuci_mobil'], { gain: 0.86, rateMin: 0.96, rateMax: 1.04, echoMix: 0.2 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const freqs = [523.25, 659.25, 783.99, 987.77, 1318.5];
  freqs.forEach((f, i) => {
    if (!rt.ctx || !rt.masterGain) return;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + i * 0.055);
    gain.gain.setValueAtTime(0.001, now + i * 0.055);
    gain.gain.linearRampToValueAtTime(0.24 * rt.sfxVol * getChimeDuckFactor(rt), now + i * 0.055 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.42);
    osc.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.28);
    osc.start(now + i * 0.055);
    osc.stop(now + i * 0.055 + 0.44);
  });
}

export function playPaintSpraySound(rt: AudioRuntime, intensity = 1, ensureReady?: () => boolean): void {
  if (rt.muted) return;
  if (ensureReady && !ensureReady()) return;
  if (!rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const dur = 0.28;
  const sampleCount = Math.max(1, Math.floor(rt.ctx.sampleRate * dur));
  const buf = rt.ctx.createBuffer(1, sampleCount, rt.ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < sampleCount; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - (i / sampleCount) * 0.35);
  }
  const src = rt.ctx.createBufferSource();
  src.buffer = buf;
  const filter = rt.ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(1600, now);
  filter.frequency.exponentialRampToValueAtTime(2800, now + dur);
  filter.Q.value = 1.4;
  const gain = rt.ctx.createGain();
  const vol = Math.min(0.32, 0.14 * intensity) * rt.sfxVol * getChimeDuckFactor(rt);
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(vol, now + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  src.connect(filter);
  filter.connect(gain);
  gain.connect(bus);
  src.start(now);
  src.stop(now + dur + 0.02);
}

export function playPaintColorVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  spec: { id: string; hex: string; nameEn: string; nameId: string },
  opts: {
    lang: 'en' | 'id' | 'both';
    phraseStyle: 'color' | 'color_vehicle';
    assetId?: string;
    fallbackPhrase: string;
    preferTts?: boolean;
  },
): void {
  if (rt.muted) return;
  stopEduVoice(rt);
  playTunnelWashChime(rt, ensureReady);

  const coreColors = new Set(['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'cyan']);
  const colorKey = spec.id.toLowerCase();
  const isRecorded = coreColors.has(colorKey) && !opts.preferTts;

  if (opts.phraseStyle === 'color_vehicle' && opts.assetId && opts.lang !== 'both' && !opts.preferTts) {
    // Pass canonical color id (e.g. 'red'), NOT hex '#ef4444', so edu/warna_<lang>/<id> resolves!
    playColoredVehicleVoice(rt, ensureReady, opts.assetId, colorKey, opts.fallbackPhrase, opts.lang);
    return;
  }

  if (opts.lang === 'both') {
    if (isRecorded && opts.phraseStyle === 'color') {
      playEduSequence(
        rt,
        ensureReady,
        [{ folders: [`edu/warna_en/${colorKey}`] }, { folders: [`edu/warna_id/${colorKey}`] }],
        { gapMs: 260, fallbackText: opts.fallbackPhrase, lang: 'en', mode: 'hybrid' },
      );
      return;
    }
    speakEdu(rt, opts.fallbackPhrase, 'en', 'tts-only', { rate: 0.88, pitch: 1.05, minDuckMs: 1800, allowEvenIfNoTts: true });
    return;
  }

  const activeLang = opts.lang;
  const spokenText = opts.phraseStyle === 'color' ? (activeLang === 'id' ? spec.nameId : spec.nameEn) : opts.fallbackPhrase;
  if (isRecorded && opts.phraseStyle === 'color') {
    playEduCue(rt, ensureReady, [`edu/warna_${activeLang}/${colorKey}`], { fallbackText: spokenText, lang: activeLang, mode: 'hybrid' });
    return;
  }
  speakEdu(rt, spokenText, activeLang, 'tts-only', { rate: 0.88, pitch: 1.06, minDuckMs: 1450, allowEvenIfNoTts: true });
}

export function playQuizSuccessFanfare(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  playVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void,
  opts?: { skipPraise?: boolean },
): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const freqs = [587.33, 739.99, 880, 1174.66];
  const peakGain = opts?.skipPraise ? 0.16 : 0.28;
  freqs.forEach((f, i) => {
    if (!rt.ctx || !rt.masterGain) return;
    const osc = rt.ctx.createOscillator();
    const over = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + i * 0.07);
    over.type = 'sine';
    over.frequency.setValueAtTime(f * 2, now + i * 0.07);
    gain.gain.setValueAtTime(peakGain * rt.sfxVol * getChimeDuckFactor(rt), now + i * 0.07);
    gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.5);
    osc.connect(gain);
    over.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.3);
    osc.start(now + i * 0.07);
    over.start(now + i * 0.07);
    osc.stop(now + i * 0.07 + 0.52);
    over.stop(now + i * 0.07 + 0.52);
  });
  if (opts?.skipPraise) return;
  if (!playSfxFromFolders(rt, ensureReady, ['edu/pujian_id', 'edu/pujian_en'], { gain: 0.9, echoMix: 0.14, isEduVoice: true })) {
    playVocal('cheer', { priority: true, distanceScale: 0.78 });
  }
}

export function playCountdownTick(rt: AudioRuntime, ensureReady: () => boolean, value: 1 | 2 | 3): void {
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, 'edu_quiz');
  const osc = rt.ctx.createOscillator();
  const g = rt.ctx.createGain();
  osc.type = 'triangle';
  const baseHz = value === 1 ? 880 : value === 2 ? 660 : 523.25;
  osc.frequency.setValueAtTime(baseHz, now);
  osc.frequency.exponentialRampToValueAtTime(baseHz * (value === 1 ? 1.18 : 1.04), now + 0.12);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(0.22 * rt.sfxVol * getChimeDuckFactor(rt), now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
  osc.connect(g);
  g.connect(bus);
  sendEcho(rt, g, 0.18, 'edu_quiz');
  osc.start(now);
  osc.stop(now + 0.22);
}

export function playGarageSuccessChime(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  playVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void,
): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
  notes.forEach((f, idx) => {
    if (!rt.ctx || !rt.masterGain) return;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f, now + idx * 0.06);
    gain.gain.setValueAtTime(0.26 * rt.sfxVol * getChimeDuckFactor(rt), now + idx * 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.44);
    osc.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.28);
    osc.start(now + idx * 0.06);
    osc.stop(now + idx * 0.06 + 0.46);
  });
  if (!playSfxFromFolders(rt, ensureReady, ['edu/pujian_id', 'edu/pujian_en'], { gain: 0.88, echoMix: 0.14 })) {
    playVocal('cheer', { priority: true, distanceScale: 0.72 });
  }
}

export function playCountPopChime(rt: AudioRuntime, n: number): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const freq = getNumberNoteFreq(n);
  const osc = rt.ctx.createOscillator();
  const gain = rt.ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(freq * 0.85, now);
  osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.08);
  gain.gain.setValueAtTime(0.28 * rt.sfxVol * getChimeDuckFactor(rt), now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
  osc.connect(gain);
  gain.connect(bus);
  sendEcho(rt, gain, 0.22);
  osc.start(now);
  osc.stop(now + 0.3);
}

export function playBirthdaySongChime(rt: AudioRuntime, ensureReady: () => boolean): void {
  if (!rt.started || !rt.ctx || !rt.masterGain || rt.muted) return;
  if (playSfxFromFolders(rt, ensureReady, ['edu/ultah_en', 'edu/ultah_id'], { gain: 0.9, rateMin: 0.99, rateMax: 1.01, echoMix: 0.14 })) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = rt.sfxGainNode ?? rt.masterGain;
  const melody: [number, number][] = [
    [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [349.23, 0.38], [329.63, 0.65],
    [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [392.0, 0.38], [349.23, 0.7],
  ];
  let offset = 0;
  for (const [freq, dur] of melody) {
    if (!rt.ctx || !rt.masterGain) break;
    const osc = rt.ctx.createOscillator();
    const gain = rt.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 2, now + offset);
    gain.gain.setValueAtTime(0.001, now + offset);
    gain.gain.linearRampToValueAtTime(0.24 * rt.sfxVol * getChimeDuckFactor(rt), now + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur * 0.92);
    osc.connect(gain);
    gain.connect(bus);
    sendEcho(rt, gain, 0.24);
    osc.start(now + offset);
    osc.stop(now + offset + dur);
    offset += dur;
  }
}
