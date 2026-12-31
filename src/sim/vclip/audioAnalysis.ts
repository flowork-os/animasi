import { computeMultiBandCurves } from './audioBands.ts';
import type { VClipAudioAnalysis } from './types.ts';

/**
 * Pure PCM analyzer for music videos (zero DOM/AudioContext dependencies).
 * Computes a 1Hz energy curve, onset/beat peak timestamps, estimated BPM,
 * and strongest chorus window for auto-clipping 9:16 promo Shorts.
 */
export function analyzePcmForVClip(
  monoSamples: Float32Array,
  sampleRate: number,
): VClipAudioAnalysis {
  const safeSr = Math.max(1000, Math.round(sampleRate));
  const durationSec = monoSamples.length / safeSr;
  if (durationSec <= 0.5) {
    return {
      durationSec: Math.max(1, durationSec),
      bpm: 96,
      beatTimesSec: [0, 0.625],
      energyCurve: [0.5],
      peakChorusStartSec: 0,
      peakChorusEndSec: Math.min(45, Math.max(1, durationSec)),
    };
  }

  // 1) 1-second RMS energy curve (normalized 0..1)
  const binCount = Math.max(1, Math.ceil(durationSec));
  const rawEnergy: number[] = new Array(binCount).fill(0);
  let maxEnergy = 0.0001;
  for (let b = 0; b < binCount; b++) {
    const start = b * safeSr;
    const end = Math.min(monoSamples.length, (b + 1) * safeSr);
    const step = Math.max(1, Math.floor((end - start) / 1024));
    let sumSq = 0;
    let count = 0;
    for (let i = start; i < end; i += step) {
      const s = monoSamples[i];
      sumSq += s * s;
      count++;
    }
    const rms = count > 0 ? Math.sqrt(sumSq / count) : 0;
    rawEnergy[b] = rms;
    if (rms > maxEnergy) maxEnergy = rms;
  }
  const energyCurve = rawEnergy.map((v) => Math.max(0, Math.min(1, v / maxEnergy)));

  // 2) Short-window (0.05s) onset peak detector for beat timestamps
  const winSize = Math.max(64, Math.floor(safeSr * 0.05));
  const env: number[] = [];
  for (let i = 0; i + winSize <= monoSamples.length; i += winSize) {
    const stride = Math.max(1, Math.floor(winSize / 64));
    let sum = 0;
    let n = 0;
    for (let j = i; j < i + winSize; j += stride) {
      sum += Math.abs(monoSamples[j]);
      n++;
    }
    env.push(n > 0 ? sum / n : 0);
  }

  const beatTimesSec: number[] = [];
  const minGapFrames = 6; // ~0.30s -> max 200 BPM
  let lastBeatFrame = -minGapFrames;
  for (let i = 2; i < env.length - 2; i++) {
    const localStart = Math.max(0, i - 16);
    const localEnd = Math.min(env.length, i + 16);
    let localAvg = 0;
    for (let k = localStart; k < localEnd; k++) localAvg += env[k];
    localAvg /= Math.max(1, localEnd - localStart);

    const isPeak = env[i] > env[i - 1] && env[i] >= env[i + 1] && env[i] > localAvg * 1.28;
    if (isPeak && i - lastBeatFrame >= minGapFrames) {
      beatTimesSec.push(Math.round(i * 0.05 * 100) / 100);
      lastBeatFrame = i;
    }
  }

  // 3) Estimate BPM from median inter-beat interval clamped to realistic 65..175 BPM
  let bpm = 96;
  if (beatTimesSec.length >= 4) {
    const intervals: number[] = [];
    for (let i = 1; i < beatTimesSec.length; i++) {
      const diff = beatTimesSec[i] - beatTimesSec[i - 1];
      if (diff >= 0.32 && diff <= 1.2) intervals.push(diff);
    }
    if (intervals.length >= 3) {
      intervals.sort((a, b) => a - b);
      const med = intervals[Math.floor(intervals.length / 2)];
      bpm = Math.max(65, Math.min(175, Math.round(60 / med)));
    }
  }

  // Fill fallback steady grid if audio is ultra-ambient (no strong drum transients)
  const finalBeats = beatTimesSec.length >= 4
    ? beatTimesSec
    : Array.from({ length: Math.ceil((durationSec * bpm) / 60) }, (_, idx) =>
        Math.round(((idx * 60) / bpm) * 100) / 100,
      );

  const autoClipSec = Math.min(45, Math.max(20, Math.round(durationSec * 0.45)));
  const chorus = findBestChorusWindow(energyCurve, durationSec, autoClipSec);
  return {
    durationSec: Math.round(durationSec * 100) / 100,
    bpm,
    beatTimesSec: finalBeats,
    energyCurve,
    peakChorusStartSec: chorus.startSec,
    peakChorusEndSec: chorus.endSec,
    multiBand: computeMultiBandCurves(monoSamples, safeSr),
  };
}

/**
 * Slides a window across the 1Hz energy curve to locate the strongest Chorus hook
 * suitable for 9:16 promo Shorts (20–45s).
 */
export function findBestChorusWindow(
  energyCurve: readonly number[],
  durationSec: number,
  clipSec = 45,
): { startSec: number; endSec: number } {
  const safeDur = Math.max(1, durationSec);
  const targetLen = Math.min(safeDur, Math.max(1, clipSec));
  if (energyCurve.length <= targetLen) {
    return { startSec: 0, endSec: Math.round(targetLen * 10) / 10 };
  }

  const win = Math.max(1, Math.round(targetLen));
  const minStart = Math.min(Math.floor(safeDur * 0.12), Math.max(0, energyCurve.length - win));
  let bestStart = minStart;
  let bestScore = -1;

  for (let s = minStart; s <= energyCurve.length - win; s++) {
    let sum = 0;
    for (let k = s; k < s + win; k++) sum += energyCurve[k] ?? 0;
    // Tiny tie-breaker favoring windows that open directly on the hook energy.
    const hookBias = ((energyCurve[s] ?? 0) + (energyCurve[s + 1] ?? 0)) * 0.01;
    const score = sum + hookBias;
    if (score > bestScore) {
      bestScore = score;
      bestStart = s;
    }
  }

  return {
    startSec: bestStart,
    endSec: Math.min(safeDur, Math.round((bestStart + targetLen) * 10) / 10),
  };
}

export function buildSyntheticBeatGrid(durationSec: number, bpm: number): number[] {
  const safeBpm = Math.max(60, Math.min(180, bpm));
  const step = 60 / safeBpm;
  const out: number[] = [];
  for (let t = 0; t <= durationSec; t += step) {
    out.push(Math.round(t * 100) / 100);
  }
  return out;
}
