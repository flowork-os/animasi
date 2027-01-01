import type { VClipAudioBandsFrame, VClipMultiBandCurves } from './types.ts';
import { computeSpectrum16Bins, synthesizeSpectrumFromBands } from './audioSpectrum.ts';
export { SPECTRUM16_BAND_HZ, downsampleSpectrum8, synthesizeSpectrumFromBands } from './audioSpectrum.ts';

const DEFAULT_BANDS_HZ = 4; // 0.25s per bin: crisp beat/vocal/hat resolution, compact JSON
const BASS_CUTOFF_HZ = 220;
const MID_CUTOFF_HZ = 2200;

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function normalizeCurve(raw: number[]): number[] {
  let maxVal = 0.0001;
  for (let i = 0; i < raw.length; i++) if (raw[i] > maxVal) maxVal = raw[i];
  return raw.map((v) => Math.round(clamp01(v / maxVal) * 1000) / 1000);
}

/**
 * Pure 3-band PCM energy decomposition (zero DOM/AudioContext dependencies).
 * Splits mono samples via 1-pole low-pass cascade into bass (~20-220Hz),
 * mid/vocal (~220-2200Hz), and treble (>2200Hz) RMS envelopes.
 */
export function computeMultiBandCurves(
  monoSamples: Float32Array,
  sampleRate: number,
  rateHz = DEFAULT_BANDS_HZ,
): VClipMultiBandCurves {
  const safeSr = Math.max(1000, Math.round(sampleRate));
  const safeRate = Math.max(1, Math.min(16, Math.round(rateHz)));
  const durationSec = monoSamples.length / safeSr;
  if (durationSec <= 0.2 || monoSamples.length < 32) {
    return { sampleRateHz: safeRate, bass: [0.5], mid: [0.5], treble: [0.35] };
  }

  const binSamples = Math.max(16, Math.floor(safeSr / safeRate));
  const binCount = Math.max(1, Math.ceil(monoSamples.length / binSamples));
  const alphaBass = 1 - Math.exp((-2 * Math.PI * BASS_CUTOFF_HZ) / safeSr);
  const alphaMid = 1 - Math.exp((-2 * Math.PI * MID_CUTOFF_HZ) / safeSr);

  const rawBass: number[] = new Array(binCount).fill(0);
  const rawMid: number[] = new Array(binCount).fill(0);
  const rawTreble: number[] = new Array(binCount).fill(0);

  let lpBass = 0;
  let lpMid = 0;
  for (let b = 0; b < binCount; b++) {
    const start = b * binSamples;
    const end = Math.min(monoSamples.length, start + binSamples);
    let sb = 0;
    let sm = 0;
    let st = 0;
    let n = 0;
    for (let i = start; i < end; i++) {
      const x = monoSamples[i];
      lpBass += alphaBass * (x - lpBass);
      lpMid += alphaMid * (x - lpMid);
      const mid = lpMid - lpBass;
      const high = x - lpMid;
      sb += lpBass * lpBass;
      sm += mid * mid;
      st += high * high;
      n++;
    }
    const inv = n > 0 ? 1 / n : 0;
    rawBass[b] = Math.sqrt(sb * inv);
    rawMid[b] = Math.sqrt(sm * inv);
    rawTreble[b] = Math.sqrt(st * inv);
  }

  return {
    sampleRateHz: safeRate,
    bass: normalizeCurve(rawBass),
    mid: normalizeCurve(rawMid),
    treble: normalizeCurve(rawTreble),
    spectrum16: computeSpectrum16Bins(monoSamples, safeSr, binSamples, binCount),
  };
}

function interpBin(arr: readonly number[], pos: number): number {
  if (arr.length === 0) return 0;
  const clamped = Math.max(0, Math.min(arr.length - 1, pos));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(arr.length - 1, i0 + 1);
  const frac = clamped - i0;
  return clamp01((arr[i0] ?? 0) * (1 - frac) + (arr[i1] ?? 0) * frac);
}

/**
 * Evaluates live bass/mid/treble intensity [0..1] at timeSec.
 * Uses analyzed multi-band PCM curves when available, otherwise falls back to
 * a musical BPM/beat-locked synthetic contour so preview stays lively with zero audio.
 */
export function sampleAudioBands(
  multiBand: VClipMultiBandCurves | undefined,
  beatPulse01: number,
  timeSec: number,
  bpm: number,
  sectionEnergy01: number,
): VClipAudioBandsFrame {
  if (multiBand && multiBand.bass.length > 0) {
    const pos = Math.max(0, timeSec) * Math.max(1, multiBand.sampleRateHz);
    const bassRaw = interpBin(multiBand.bass, pos);
    const midRaw = interpBin(multiBand.mid, pos);
    const trebleRaw = interpBin(multiBand.treble, pos);
    const base = {
      bass: clamp01(bassRaw * 0.72 + beatPulse01 * 0.42),
      mid: clamp01(midRaw * 0.85 + sectionEnergy01 * 0.2),
      treble: clamp01(trebleRaw * 0.85 + Math.abs(Math.sin(timeSec * 7.2)) * 0.14 * sectionEnergy01),
    };
    const spec = synthesizeSpectrumFromBands(base, beatPulse01, timeSec, bpm, sectionEnergy01, multiBand);
    return { ...base, ...spec };
  }
  const safeBpm = Math.max(60, Math.min(180, bpm || 90));
  const beatHz = safeBpm / 60;
  const energy = clamp01(sectionEnergy01 || 0.55);
  const hatPhase = (timeSec * beatHz * 2) % 1;
  const hatSpike = Math.exp(-hatPhase * 8.5);
  const base = {
    bass: clamp01(beatPulse01 * 0.88 + energy * 0.22),
    mid: clamp01(energy * (0.58 + 0.34 * (0.5 + 0.5 * Math.sin(timeSec * beatHz * Math.PI)))),
    treble: clamp01(hatSpike * 0.65 * energy + (0.2 + 0.15 * Math.sin(timeSec * 5.4)) * energy),
  };
  const spec = synthesizeSpectrumFromBands(base, beatPulse01, timeSec, safeBpm, energy);
  return { ...base, ...spec };
}

/**
 * Splits a lyric line progress [0..1] into word-level karaoke highlight index & fill.
 */
export function computeKineticWordProgress(
  lineProgress01: number,
  wordCount: number,
): { activeWordIdx: number; wordFill01: number } {
  const safeCount = Math.max(1, Math.floor(wordCount));
  const p = clamp01(lineProgress01);
  // Subtle lead-out so final word finishes solidly before line fades out
  const scaled = Math.min(safeCount - 0.0001, p * safeCount * 1.06);
  const activeWordIdx = Math.min(safeCount - 1, Math.floor(scaled));
  const wordFill01 = clamp01(scaled - activeWordIdx);
  return { activeWordIdx, wordFill01 };
}

/**
 * Generates minimalist, symmetrical equalizer bar heights [0..1] driven by 3 frequency bands.
 */
export function buildVisualizerBars(
  bands: VClipAudioBandsFrame,
  timeSec: number,
  barCount = 24,
): number[] {
  const count = Math.max(6, Math.min(64, Math.floor(barCount)));
  const out: number[] = new Array(count);
  const half = (count - 1) * 0.5;
  for (let i = 0; i < count; i++) {
    const normDist = half > 0 ? Math.abs(i - half) / half : 0; // 0 center (bass), 1 edges (treble)
    if (bands.spectrum16 && bands.spectrum16.length >= 16) {
      const idx = Math.min(15, Math.round(normDist * 15));
      const v = bands.spectrum16[idx] ?? 0.2;
      out[i] = Math.round(clamp01(0.14 + v * 0.86) * 1000) / 1000;
    } else {
      const baseEnergy =
        normDist < 0.38
          ? bands.bass * (1 - normDist * 0.28) + bands.mid * normDist * 0.28
          : normDist < 0.72
            ? bands.mid * 0.8 + bands.bass * 0.15 + bands.treble * 0.15
            : bands.treble * 0.82 + bands.mid * 0.18;
      const ripple = 0.62 + 0.38 * Math.sin(timeSec * (4.2 + normDist * 5.0) + i * 0.78);
      out[i] = Math.round(clamp01(0.2 + baseEnergy * 0.8 * ripple) * 1000) / 1000;
    }
  }
  return out;
}
