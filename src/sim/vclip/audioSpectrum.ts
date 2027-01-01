import type { VClipAudioBandsFrame, VClipMultiBandCurves } from './types.ts';

/**
 * 16 log-spaced cutoff frequencies (Hz) covering sub-bass (~55Hz) to air/hi-hat (~9kHz).
 * Pure deterministic PCM filterbank (zero DOM / AudioContext / FFT allocation).
 */
export const SPECTRUM16_BAND_HZ: readonly number[] = [
  55, 85, 130, 190, 270, 380, 520, 720,
  980, 1320, 1780, 2400, 3250, 4400, 6000, 8200,
];

function clamp01(v: number): number {
  return v <= 0 ? 0 : v >= 1 ? 1 : v;
}

function normalizeBins(raw: number[][]): number[][] {
  let peak = 0.0001;
  for (let b = 0; b < raw.length; b++) {
    const row = raw[b];
    for (let k = 0; k < row.length; k++) if (row[k] > peak) peak = row[k];
  }
  const inv = 1 / peak;
  return raw.map((row) => row.map((v) => Math.round(clamp01(v * inv) * 1000) / 1000));
}

/**
 * Computes deterministic 16-bar RMS spectrum bins per time step [0..1].
 * Returns flat array of binCount * 16 values for compact serialization.
 */
export function computeSpectrum16Bins(
  monoSamples: Float32Array,
  sampleRate: number,
  binSamples: number,
  binCount: number,
): number[][] {
  const bands = SPECTRUM16_BAND_HZ.length;
  const alphas = SPECTRUM16_BAND_HZ.map((hz) => 1 - Math.exp((-2 * Math.PI * hz) / sampleRate));
  const lp = new Float64Array(bands);
  const raw: number[][] = Array.from({ length: binCount }, () => new Array<number>(bands).fill(0));

  for (let b = 0; b < binCount; b++) {
    const start = b * binSamples;
    const end = Math.min(monoSamples.length, start + binSamples);
    const sums = new Float64Array(bands);
    let n = 0;
    for (let i = start; i < end; i++) {
      const x = monoSamples[i];
      let prev = 0;
      for (let k = 0; k < bands; k++) {
        lp[k] += alphas[k] * (x - lp[k]);
        const bp = k === bands - 1 ? x - prev : lp[k] - prev;
        sums[k] += bp * bp;
        prev = lp[k];
      }
      n++;
    }
    const inv = n > 0 ? 1 / n : 0;
    for (let k = 0; k < bands; k++) raw[b][k] = Math.sqrt(sums[k] * inv);
  }
  return normalizeBins(raw);
}

/** Downsamples a 16-band spectrum array into 8 crisp pairs (max-weighted average). */
export function downsampleSpectrum8(spec16: readonly number[]): number[] {
  const out = new Array<number>(8);
  for (let i = 0; i < 8; i++) {
    const a = spec16[i * 2] ?? 0;
    const b = spec16[i * 2 + 1] ?? a;
    out[i] = Math.round(clamp01(Math.max(a, b) * 0.65 + (a + b) * 0.175) * 1000) / 1000;
  }
  return out;
}

/** Interpolates a 16-bar spectrum frame from precomputed PCM bins at `pos`. */
export function interpSpectrum16(bins: readonly number[][] | undefined, pos: number): number[] | null {
  if (!bins || bins.length === 0) return null;
  const clamped = Math.max(0, Math.min(bins.length - 1, pos));
  const i0 = Math.floor(clamped);
  const i1 = Math.min(bins.length - 1, i0 + 1);
  const frac = clamped - i0;
  const r0 = bins[i0];
  const r1 = bins[i1];
  if (!r0 || r0.length < 16) return null;
  const out = new Array<number>(16);
  for (let k = 0; k < 16; k++) {
    out[k] = Math.round(clamp01((r0[k] ?? 0) * (1 - frac) + (r1?.[k] ?? r0[k] ?? 0) * frac) * 1000) / 1000;
  }
  return out;
}

/**
 * Builds deterministic 16-bar & 8-bar spectrum frames from bass/mid/treble & beatPulse01
 * so preview without audio or legacy analyzed curves still drives vivid 3D EQ towers.
 */
export function synthesizeSpectrumFromBands(
  bands: Pick<VClipAudioBandsFrame, 'bass' | 'mid' | 'treble'>,
  beatPulse01: number,
  timeSec: number,
  bpm: number,
  energy01: number,
  multiBand?: Pick<VClipMultiBandCurves, 'spectrum16' | 'sampleRateHz'>,
): { spectrum16: number[]; spectrum8: number[] } {
  const realBins = multiBand?.spectrum16
    ? interpSpectrum16(multiBand.spectrum16, Math.max(0, timeSec) * Math.max(1, multiBand.sampleRateHz))
    : null;
  if (realBins) {
    const blended = realBins.map((v, k) => {
      const kickBoost = k < 4 ? beatPulse01 * (0.28 - k * 0.05) : 0;
      return Math.round(clamp01(v * 0.85 + kickBoost) * 1000) / 1000;
    });
    return { spectrum16: blended, spectrum8: downsampleSpectrum8(blended) };
  }

  const beatHz = Math.max(60, Math.min(180, bpm || 90)) / 60;
  const en = clamp01(energy01 || 0.6);
  const spec16 = new Array<number>(16);
  for (let k = 0; k < 16; k++) {
    const u = k / 15; // 0 sub-bass -> 1 treble
    const base = u < 0.3
      ? bands.bass * (1 - u * 0.35) + beatPulse01 * 0.22
      : u < 0.7
        ? bands.mid * 0.82 + bands.bass * 0.14 + bands.treble * 0.14
        : bands.treble * 0.86 + bands.mid * 0.18;
    const wave = 0.62 + 0.38 * Math.sin(timeSec * (beatHz * 2.2 + k * 0.65) + k * 0.92);
    const tilt = 0.82 + 0.18 * (1 - Math.abs(u - 0.32));
    spec16[k] = Math.round(clamp01(0.08 + base * wave * tilt * (0.72 + en * 0.32)) * 1000) / 1000;
  }
  return { spectrum16: spec16, spectrum8: downsampleSpectrum8(spec16) };
}
