import type {
  VClipAction,
  VClipAudioAnalysis,
  VClipCastMode,
  VClipMoodPresetId,
  VClipSectionKind,
  VClipSegment,
} from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

import { VCLIP_EXPRESSION_SPECS, type VClipExpressionId, type VClipExpressionVisualSpec } from './expressions.ts';

export type VClipStoryArcId = 'none' | 'classic_ballad' | 'night_drive_arc' | 'cinematic_climax';
export { VCLIP_EXPRESSION_SPECS, type VClipExpressionId, type VClipExpressionVisualSpec };

export const VCLIP_STORY_ARCS: readonly { id: VClipStoryArcId; label: string }[] = [
  { id: 'none', label: 'Bebas (Standar)' },
  { id: 'classic_ballad', label: 'Ballad Melankolis' },
  { id: 'night_drive_arc', label: 'Perjalanan Malam' },
  { id: 'cinematic_climax', label: 'Klimaks Sinematik' },
];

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
}

interface ArcBeatSpec {
  label: string;
  sectionKind: VClipSectionKind;
  ratio: number;
  energy01: number;
  worldMapId: string;
  setpieceId?: VClipSetpieceId;
  action: VClipAction;
  duoAction?: VClipAction;
  weather: VClipSegment['weather'];
  colorGrade: VClipSegment['colorGrade'];
  camera: VClipSegment['camera'];
}

const ARC_TEMPLATES: Record<Exclude<VClipStoryArcId, 'none'>, readonly ArcBeatSpec[]> = {
  classic_ballad: [
    { label: 'Intro Sepi', sectionKind: 'intro', ratio: 0.14, energy01: 0.28, worldMapId: 'salju', setpieceId: 'bedroom_window', action: 'sit_think', weather: 'rain_soft', colorGrade: 'sad_rain_blue', camera: 'wide_establishing' },
    { label: 'Verse 1', sectionKind: 'verse', ratio: 0.18, energy01: 0.44, worldMapId: 'lembah_sakura', action: 'walk_sad', duoAction: 'duo_walk', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'side_track' },
    { label: 'Chorus 1', sectionKind: 'chorus', ratio: 0.22, energy01: 0.86, worldMapId: 'festival_lampion', action: 'sway_sing', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'orbit_chorus' },
    { label: 'Bridge Memori', sectionKind: 'bridge', ratio: 0.16, energy01: 0.56, worldMapId: 'pesisir', setpieceId: 'train_sunset', action: 'look_sky', duoAction: 'duo_apart', weather: 'dust_golden', colorGrade: 'monochrome_film', camera: 'over_shoulder' },
    { label: 'Final Chorus', sectionKind: 'chorus', ratio: 0.18, energy01: 0.94, worldMapId: 'teluk_aurora', action: 'run_dramatic', weather: 'snow_drift', colorGrade: 'cyber_neon', camera: 'low_hero' },
    { label: 'Outro Resolusi', sectionKind: 'outro', ratio: 0.12, energy01: 0.3, worldMapId: 'pesisir', setpieceId: 'wooden_pier', action: 'sit_bench', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'wide_establishing' },
  ],
  night_drive_arc: [
    { label: 'Intro Kota', sectionKind: 'intro', ratio: 0.15, energy01: 0.36, worldMapId: 'kota_cyberpunk', action: 'sit_bench', weather: 'rain_soft', colorGrade: 'cyber_neon', camera: 'wide_establishing' },
    { label: 'Verse Drive', sectionKind: 'verse', ratio: 0.2, energy01: 0.55, worldMapId: 'sirkuit', action: 'drive_cruise', weather: 'none', colorGrade: 'cyber_neon', camera: 'car_side_rig' },
    { label: 'Chorus Neon', sectionKind: 'chorus', ratio: 0.22, energy01: 0.9, worldMapId: 'kota_cyberpunk', action: 'car_window_view', weather: 'rain_soft', colorGrade: 'cyber_neon', camera: 'orbit_chorus' },
    { label: 'Bridge Kafe', sectionKind: 'bridge', ratio: 0.15, energy01: 0.48, worldMapId: 'hutan_kunang', setpieceId: 'night_cafe', action: 'sit_think', duoAction: 'duo_apart', weather: 'dust_golden', colorGrade: 'warm_sunset', camera: 'over_shoulder' },
    { label: 'Final Drive', sectionKind: 'chorus', ratio: 0.16, energy01: 0.92, worldMapId: 'kota_mini', action: 'drive_cruise', weather: 'lantern_rise', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Outro Fajar', sectionKind: 'outro', ratio: 0.12, energy01: 0.32, worldMapId: 'pesisir', action: 'look_sky', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'wide_establishing' },
  ],
  cinematic_climax: [
    { label: 'Intro Sunyi', sectionKind: 'intro', ratio: 0.12, energy01: 0.25, worldMapId: 'gunung', action: 'look_sky', weather: 'snow_drift', colorGrade: 'sad_rain_blue', camera: 'wide_establishing' },
    { label: 'Verse Awal', sectionKind: 'verse', ratio: 0.18, energy01: 0.5, worldMapId: 'padang', action: 'walk_normal', duoAction: 'duo_walk', weather: 'dust_golden', colorGrade: 'clean_daylight', camera: 'side_track' },
    { label: 'Chorus 1', sectionKind: 'chorus', ratio: 0.22, energy01: 0.88, worldMapId: 'mega_ramp', action: 'sway_sing', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'low_hero' },
    { label: 'Bridge Panggung', sectionKind: 'bridge', ratio: 0.16, energy01: 0.62, worldMapId: 'hutan_kunang', setpieceId: 'acoustic_stage', action: 'sway_sing', weather: 'lantern_rise', colorGrade: 'monochrome_film', camera: 'over_shoulder' },
    { label: 'Klimaks', sectionKind: 'chorus', ratio: 0.2, energy01: 0.98, worldMapId: 'teluk_aurora', action: 'run_dramatic', weather: 'lantern_rise', colorGrade: 'cyber_neon', camera: 'orbit_chorus' },
    { label: 'Outro Damai', sectionKind: 'outro', ratio: 0.12, energy01: 0.3, worldMapId: 'lembah_sakura', action: 'sit_bench', weather: 'sakura_petals', colorGrade: 'warm_sunset', camera: 'wide_establishing' },
  ],
};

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
): VClipCharacterActingState {
  const t = Math.max(0, timeSec) + phaseOffset;
  const mid = Math.max(0, Math.min(1, audioMid01));

  // Natural asymmetric eye blink every ~3.8s
  const blinkCycle = t % 3.85;
  let blink01 = 0;
  if (blinkCycle > 3.55 && blinkCycle < 3.74) {
    blink01 = Math.sin(((blinkCycle - 3.55) / 0.19) * Math.PI);
  }

  let expression: VClipExpressionId = emotionOverride ?? 'neutral';
  if (!emotionOverride) {
    if (hasLyric || action === 'sway_sing' || action === 'duo_duet_music') expression = 'singing';
    else if (action === 'smash_guitar' || action === 'duo_argue' || action === 'tear_letter' || action === 'sweep_desk' || action === 'pound_table' || action === 'rip_diary' || action === 'duo_jealous') expression = 'angry';
    else if (action === 'shout_sky' || action === 'pack_suitcase' || action === 'close_door' || action === 'duo_chase_stay') expression = 'determined';
    else if (action === 'drop_umbrella' || action === 'duo_walk_away' || action === 'hug_knees' || action === 'cover_face') expression = 'crying';
    else if (action === 'pick_flower' || action === 'duo_umbrella' || action === 'duo_give_flower' || action === 'duo_slow_dance' || action === 'duo_share_scarf' || action === 'duo_awkward_meet' || action === 'kick_sand') expression = 'shy';
    else if (action === 'sip_coffee' || action === 'stretch_sunrise' || action === 'duo_hug' || action === 'duo_campfire' || action === 'duo_make_up' || action === 'water_plant' || action === 'duo_watch_sunset' || action === 'duo_comfort' || action === 'paint_canvas' || action === 'duo_cafe_date' || action === 'duo_rowboat' || action === 'duo_quiet_bench' || action === 'open_curtain' || action === 'smile_ahead' || action === 'duo_train_ride') expression = 'relieved';
    else if (action === 'write_letter' || action === 'read_letter' || action === 'window_rain' || action === 'look_sky' || action === 'car_window_view' || action === 'duo_wave_goodbye' || action === 'release_lantern' || action === 'throw_stone' || action === 'play_guitar_solo' || action === 'paper_plane' || action === 'duo_stargaze' || action === 'look_photo' || action === 'listen_headphones' || action === 'take_photo' || action === 'sit_swing' || action === 'check_watch' || action === 'look_mirror' || action === 'place_ring' || action === 'duo_return_box' || action === 'stand_pier' || action === 'walk_tracks') expression = 'longing';
    else if (action === 'walk_sad' || action === 'sit_think' || action === 'duo_apart' || action === 'duo_back_to_back' || sectionKind === 'intro') expression = 'sad';
    else if (sectionKind === 'chorus' || action === 'run_dramatic' || action === 'duo_walk' || action === 'duo_hold_hands' || action === 'duo_cinema' || action === 'duo_horse_ride' || action === 'duo_motor_ride' || action === 'hold_sparkler' || action === 'duo_picnic' || action === 'duo_birthday' || action === 'duo_selfie' || action === 'duo_play_rain' || action === 'duo_happy_wave' || action === 'duo_road_trip' || action === 'duo_amusement_park') expression = 'happy';
  }

  const spec = VCLIP_EXPRESSION_SPECS[expression] ?? VCLIP_EXPRESSION_SPECS.neutral;
  const browTiltRad = spec.browTiltRad;

  const syllableWave = 0.5 + 0.5 * Math.sin(t * 11.4) * Math.cos(t * 4.1);
  const mouthOpen01 = expression === 'singing'
    ? Math.max(0.14, Math.min(1, syllableWave * (0.38 + mid * 0.62)))
    : expression === 'happy'
      ? 0.22
      : expression === 'surprise'
        ? 0.72
        : expression === 'fear' || expression === 'crying'
          ? 0.45
          : expression === 'angry'
            ? 0.28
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
  };
}
