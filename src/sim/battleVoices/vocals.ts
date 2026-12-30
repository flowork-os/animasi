import type {
  DuckFactorResult,
  VocalReactionKind,
  VocalSynthesisPreset,
  VocalVariant,
} from './types.ts';

export const VOCAL_FORMANT_PRESETS: Record<VocalReactionKind, VocalSynthesisPreset> = {
  scream: {
    kind: 'scream', durationSec: 0.72, cooldownSec: 0.42,
    f0Start: 360, f0Mid: 790, f0End: 240, f0MidAt: 0.14,
    vibratoHz: 21, vibratoDepthHz: 34, subMix: 0.28, breathMix: 0.46, breathCenterHz: 2200,
    driveAmount: 36, outputGain: 0.62, echoMix: 0.26,
    formants: [
      { startHz: 760, midHz: 940, endHz: 620, q: 4.5, gain: 1.0 },
      { startHz: 1320, midHz: 1620, endHz: 1080, q: 5.5, gain: 0.82 },
      { startHz: 2650, midHz: 2950, endHz: 2300, q: 6.0, gain: 0.45 },
    ],
  },
  yelp: {
    kind: 'yelp', durationSec: 0.34, cooldownSec: 0.26,
    f0Start: 290, f0Mid: 860, f0End: 410, f0MidAt: 0.24,
    vibratoHz: 26, vibratoDepthHz: 22, subMix: 0.18, breathMix: 0.34, breathCenterHz: 2500,
    driveAmount: 24, outputGain: 0.56, echoMix: 0.16,
    formants: [
      { startHz: 520, midHz: 880, endHz: 660, q: 4.8, gain: 0.95 },
      { startHz: 1050, midHz: 1750, endHz: 1320, q: 5.6, gain: 0.78 },
      { startHz: 2450, midHz: 3100, endHz: 2550, q: 6.0, gain: 0.4 },
    ],
  },
  groan: {
    kind: 'groan', durationSec: 0.68, cooldownSec: 0.48,
    f0Start: 168, f0Mid: 142, f0End: 78, f0MidAt: 0.28,
    vibratoHz: 9, vibratoDepthHz: 8, subMix: 0.52, breathMix: 0.38, breathCenterHz: 880,
    driveAmount: 32, outputGain: 0.64, echoMix: 0.18,
    formants: [
      { startHz: 460, midHz: 380, endHz: 270, q: 4.2, gain: 1.0 },
      { startHz: 920, midHz: 780, endHz: 580, q: 5.0, gain: 0.72 },
      { startHz: 2150, midHz: 1900, endHz: 1650, q: 5.5, gain: 0.28 },
    ],
  },
  rage: {
    kind: 'rage', durationSec: 0.56, cooldownSec: 0.45,
    f0Start: 135, f0Mid: 245, f0End: 96, f0MidAt: 0.18,
    vibratoHz: 32, vibratoDepthHz: 24, subMix: 0.62, breathMix: 0.52, breathCenterHz: 1450,
    driveAmount: 58, outputGain: 0.68, echoMix: 0.28,
    formants: [
      { startHz: 650, midHz: 820, endHz: 480, q: 3.8, gain: 1.0 },
      { startHz: 1180, midHz: 1460, endHz: 960, q: 4.6, gain: 0.88 },
      { startHz: 2350, midHz: 2700, endHz: 2050, q: 5.2, gain: 0.52 },
    ],
  },
  cheer: {
    kind: 'cheer', durationSec: 0.58, cooldownSec: 0.42,
    f0Start: 280, f0Mid: 620, f0End: 495, f0MidAt: 0.36,
    vibratoHz: 13, vibratoDepthHz: 18, subMix: 0.18, breathMix: 0.24, breathCenterHz: 2800,
    driveAmount: 14, outputGain: 0.58, echoMix: 0.24,
    formants: [
      { startHz: 420, midHz: 780, endHz: 540, q: 4.4, gain: 0.95 },
      { startHz: 900, midHz: 1750, endHz: 2050, q: 5.4, gain: 0.82 },
      { startHz: 2550, midHz: 3000, endHz: 3250, q: 6.0, gain: 0.42 },
    ],
  },
  animal: {
    kind: 'animal', durationSec: 0.42, cooldownSec: 0.3,
    f0Start: 540, f0Mid: 1080, f0End: 380, f0MidAt: 0.22,
    vibratoHz: 29, vibratoDepthHz: 48, subMix: 0.15, breathMix: 0.28, breathCenterHz: 2900,
    driveAmount: 22, outputGain: 0.52, echoMix: 0.18,
    formants: [
      { startHz: 850, midHz: 1220, endHz: 760, q: 5.2, gain: 0.95 },
      { startHz: 1650, midHz: 2150, endHz: 1420, q: 5.8, gain: 0.78 },
      { startHz: 3100, midHz: 3500, endHz: 2700, q: 6.0, gain: 0.35 },
    ],
  },
};

const VARIANT_PROFILES: ReadonlyArray<{ label: string; pitch: number; formant: number }> = [
  { label: 'deep', pitch: 0.78, formant: 0.88 },
  { label: 'mid', pitch: 1.0, formant: 1.0 },
  { label: 'frantic', pitch: 1.24, formant: 1.12 },
  { label: 'brute', pitch: 0.66, formant: 0.8 },
];

export function pickVocalVariant(kind: VocalReactionKind, seed: number): VocalVariant {
  const base = VOCAL_FORMANT_PRESETS[kind];
  const prof = VARIANT_PROFILES[Math.abs(Math.floor(seed)) % VARIANT_PROFILES.length];
  return {
    ...base,
    f0Start: base.f0Start * prof.pitch,
    f0Mid: base.f0Mid * prof.pitch,
    f0End: base.f0End * prof.pitch,
    vibratoDepthHz: base.vibratoDepthHz * Math.min(1.25, Math.max(0.8, prof.pitch)),
    formants: [
      { ...base.formants[0], startHz: base.formants[0].startHz * prof.formant, midHz: base.formants[0].midHz * prof.formant, endHz: base.formants[0].endHz * prof.formant },
      { ...base.formants[1], startHz: base.formants[1].startHz * prof.formant, midHz: base.formants[1].midHz * prof.formant, endHz: base.formants[1].endHz * prof.formant },
      { ...base.formants[2], startHz: base.formants[2].startHz * prof.formant, midHz: base.formants[2].midHz * prof.formant, endHz: base.formants[2].endHz * prof.formant },
    ],
    pitchScale: prof.pitch,
    formantScale: prof.formant,
    variantLabel: prof.label,
  };
}

export function computeDuckFactors(input: {
  autoDucking: boolean;
  musicPlaying: boolean;
  speechDucking: boolean;
}): DuckFactorResult {
  if (!input.autoDucking) return { sfx: 1.0, engine: 1.0, chime: 1.0 };
  if (input.speechDucking) return { sfx: 0.68, engine: 0.45, chime: 0.82 };
  if (input.musicPlaying) return { sfx: 0.96, engine: 0.76, chime: 1.0 };
  return { sfx: 1.0, engine: 1.0, chime: 1.0 };
}

export function shouldTriggerCooldown(lastAtSec: number, nowSec: number, minGapSec: number): boolean {
  if (!Number.isFinite(nowSec) || !Number.isFinite(lastAtSec)) return true;
  if (nowSec < lastAtSec) return true;
  return nowSec - lastAtSec >= minGapSec;
}
