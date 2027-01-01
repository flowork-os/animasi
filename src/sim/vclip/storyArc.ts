import type {
  VClipAction,
  VClipAudioAnalysis,
  VClipCastMode,
  VClipMoodPresetId,
  VClipSectionKind,
  VClipSegment,
} from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

import { ARC_TEMPLATES, VCLIP_STORY_ARCS, type VClipStoryArcId } from './storyArcTemplates.ts';
import { VCLIP_EXPRESSION_LIST, VCLIP_EXPRESSION_SPECS, type VClipExpressionId, type VClipExpressionVisualSpec } from './expressions.ts';
import { resolveActionExpression } from './actionExpressions.ts';

export { VCLIP_EXPRESSION_LIST, VCLIP_EXPRESSION_SPECS, VCLIP_STORY_ARCS, type VClipExpressionId, type VClipExpressionVisualSpec, type VClipStoryArcId };

export interface VClipStoryArcFrame {
  speedRampMul: number;
  splitScreenAlpha: number;
  memoryCaption: string;
}

export interface VClipCharacterActingState {
  blink01: number; // 0 = open, 1 = closed
  expression: VClipExpressionId;
  mouthOpen01: number; // 0 = closed, 1 = open singing
  browTiltRad: number; // + worried/sad, - energetic
  windStrength01: number; // 0..1 hair & coat breeze
  timeSec: number;
  headPitchOffset?: number;
}

/**
 * Generates an intentional, song-length storyboard following a chosen narrative Story Arc.
 */
export function buildStoryArcStoryboard(
  arcId: Exclude<VClipStoryArcId, 'none'>,
  durationSec: number,
  _moodId: VClipMoodPresetId,
  cast: VClipCastMode,
  _analysis?: VClipAudioAnalysis | null,
): VClipSegment[] {
  const safeDur = Math.max(20, Math.round(durationSec));
  const template = ARC_TEMPLATES[arcId] ?? ARC_TEMPLATES.classic_ballad;
  const segments: VClipSegment[] = [];
  let cursor = 0;

  template.forEach((beat, idx) => {
    const startSec = Math.round(cursor * 10) / 10;
    const isLast = idx === template.length - 1;
    const endSec = isLast ? safeDur : Math.round((cursor + safeDur * beat.ratio) * 10) / 10;
    cursor = endSec;
    const action = cast === 'duo' && beat.duoAction ? beat.duoAction : beat.action;
    segments.push({
      id: `vclip_arc_${idx + 1}`,
      index: idx + 1,
      label: beat.label,
      sectionKind: beat.sectionKind,
      startSec,
      endSec: Math.max(startSec + 2, endSec),
      energy01: beat.energy01,
      mapId: beat.colorGrade === 'cyber_neon' ? 'kota_cyberpunk' : beat.colorGrade === 'sad_rain_blue' ? 'salju' : 'lembah_sakura',
      worldMapId: beat.worldMapId,
      setpieceId: beat.setpieceId,
      action,
      weather: beat.weather,
      colorGrade: beat.colorGrade,
      camera: beat.camera,
    });
  });

  return segments;
}

/**
 * Pure per-frame Story Arc dynamics: cinematic speed ramp & split-screen memory fade.
 */
export function evaluateStoryArcFrame(
  arcId: VClipStoryArcId | undefined,
  segment: Pick<VClipSegment, 'sectionKind' | 'label' | 'energy01'>,
  segmentProgress01: number,
): VClipStoryArcFrame {
  if (!arcId || arcId === 'none') {
    return { speedRampMul: 1, splitScreenAlpha: 0, memoryCaption: '' };
  }
  const p = Math.max(0, Math.min(1, segmentProgress01));
  let speedRampMul = 1;
  if (segment.sectionKind === 'chorus') {
    // Dramatic slow-mo dip near the emotional peak (35%..72% of chorus)
    speedRampMul = p > 0.35 && p < 0.72 ? 0.68 : 1.18;
  } else if (segment.sectionKind === 'outro') {
    speedRampMul = 0.74;
  } else if (segment.sectionKind === 'bridge') {
    speedRampMul = 0.82;
  }

  let splitScreenAlpha = 0;
  if (segment.sectionKind === 'chorus' || segment.sectionKind === 'bridge') {
    const fadeIn = Math.min(1, p / 0.18);
    const fadeOut = Math.min(1, (1 - p) / 0.18);
    splitScreenAlpha = Math.max(0, Math.min(1, Math.min(fadeIn, fadeOut)));
  }

  return {
    speedRampMul,
    splitScreenAlpha,
    memoryCaption: segment.sectionKind === 'bridge' ? 'MEMORI · BRIDGE' : 'MEMORI · CHORUS',
  };
}

/**
 * Pure facial acting & dynamic hair/coat wind evaluator (zero DOM/Three deps).
 */
export function evaluateCharacterActing(
  timeSec: number,
  sectionKind: VClipSectionKind,
  action: VClipAction,
  hasLyric: boolean,
  audioMid01: number,
  phaseOffset = 0,
  emotionOverride?: VClipExpressionId,
  moodId?: VClipMoodPresetId,
): VClipCharacterActingState {
  const t = Math.max(0, timeSec) + phaseOffset;
  const mid = Math.max(0, Math.min(1, audioMid01));

  const expression = resolveActionExpression(action, sectionKind, hasLyric, moodId, emotionOverride);
  const spec = VCLIP_EXPRESSION_SPECS[expression] ?? VCLIP_EXPRESSION_SPECS.neutral;
  const blinkRate = spec.blinkRateMul ?? 1;
  const blinkPeriod = 3.85 / Math.max(0.4, blinkRate);
  const blinkCycle = t % blinkPeriod;
  const blinkStart = blinkPeriod - 0.30;
  let blink01 = 0;
  if (blinkCycle > blinkStart && blinkCycle < blinkStart + 0.19) {
    blink01 = Math.sin(((blinkCycle - blinkStart) / 0.19) * Math.PI);
  }
  const browTiltRad = spec.browTiltRad;

  const syllableWave = 0.5 + 0.5 * Math.sin(t * 11.4) * Math.cos(t * 4.1);
  const mouthOpen01 = expression === 'singing'
    ? Math.max(0.14, Math.min(1, syllableWave * (0.38 + mid * 0.62)))
    : expression === 'excited'
      ? 0.56
      : expression === 'awe' || expression === 'frustrated'
        ? 0.52
        : expression === 'surprise'
          ? 0.72
          : expression === 'fear' || expression === 'crying' || expression === 'heartbroken' || expression === 'overwhelmed'
            ? 0.45
            : expression === 'angry'
              ? 0.28
              : expression === 'happy'
                ? 0.22
                : 0;

  const baseWind = action === 'run_dramatic' || action === 'drive_cruise' || action === 'car_window_view'
    ? 0.85
    : sectionKind === 'chorus'
      ? 0.62
      : 0.3;
  const windStrength01 = Math.max(0.15, Math.min(1, baseWind + Math.sin(t * 1.9) * 0.14));

  return {
    blink01: Math.max(0, Math.min(1, blink01)),
    expression,
    mouthOpen01,
    browTiltRad,
    windStrength01,
    timeSec: t,
    headPitchOffset: spec.headPitchOffset ?? 0,
  };
}
