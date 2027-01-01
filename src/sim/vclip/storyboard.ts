import { sampleAudioBands } from './audioBands.ts';
import { resolveVClipChaosSlot } from './chaosDirector.ts';
import { findActiveLyricLine } from './lyrics.ts';
import { VCLIP_MOOD_PRESETS } from './presets.ts';
import { applyIntroTestOverride, isIntroTestActiveAt } from './introTest.ts';
import {
  evaluateSponsorEndSlateAlpha,
  evaluateSponsorLowerThirdAlpha,
  normalizeVClipSponsorSettings,
} from './sponsor.ts';
import type {
  VClipAction,
  VClipActiveFrameState,
  VClipAudioAnalysis,
  VClipCameraStyle,
  VClipCastMode,
  VClipMoodPresetId,
  VClipProjectConfig,
  VClipSectionKind,
  VClipSegment,
} from './types.ts';

const INTRO_CAMERAS: readonly VClipCameraStyle[] = [
  'wide_establishing', 'crane_reveal', 'dolly_push', 'over_shoulder', 'pedestal_rise',
];

function pickCameraForAction(action: VClipAction, section: VClipSectionKind, idx: number): VClipCameraStyle {
  if (action === 'drive_cruise' || action === 'car_window_view' || action === 'roll_car_window') {
    return section === 'intro' ? 'car_side_rig' : (idx % 2 === 0 ? 'car_side_rig' : 'wide_establishing');
  }
  if (section === 'intro') return INTRO_CAMERAS[Math.abs(idx) % INTRO_CAMERAS.length];
  if (section === 'chorus') return idx % 2 === 0 ? 'orbit_chorus' : 'low_hero';
  if (section === 'bridge') return 'over_shoulder';
  return idx % 2 === 0 ? 'side_track' : 'wide_establishing';
}

function classifySection(idx: number, total: number, energy: number): { kind: VClipSectionKind; label: string } {
  if (idx === 0) return { kind: 'intro', label: 'Intro' };
  if (idx === total - 1) return { kind: 'outro', label: 'Outro' };
  if (energy >= 0.72) return { kind: 'chorus', label: `Chorus ${Math.max(1, Math.floor(idx / 2))}` };
  if (idx === Math.floor(total * 0.7)) return { kind: 'bridge', label: 'Bridge' };
  if (energy >= 0.56) return { kind: 'pre_chorus', label: 'Pre-Chorus' };
  return { kind: 'verse', label: `Verse ${idx}` };
}

/**
 * Generates an intentional, song-length storyboard with distinct maps, actions,
 * and cinematic camera choreography driven by energy & mood preset.
 */
export function buildDefaultVClipStoryboard(
  durationSec: number,
  moodId: VClipMoodPresetId,
  cast: VClipCastMode,
  analysis?: VClipAudioAnalysis | null,
): VClipSegment[] {
  const safeDur = Math.max(20, Math.round(durationSec));
  const mood = VCLIP_MOOD_PRESETS[moodId] ?? VCLIP_MOOD_PRESETS.galau_hujan;
  const targetSegLen = safeDur <= 70 ? 15 : safeDur <= 150 ? 24 : 30;
  const segCount = Math.max(3, Math.min(10, Math.round(safeDur / targetSegLen)));
  const segDur = safeDur / segCount;
  const segments: VClipSegment[] = [];

  for (let i = 0; i < segCount; i++) {
    const startSec = Math.round(i * segDur * 10) / 10;
    const endSec = i === segCount - 1 ? safeDur : Math.round((i + 1) * segDur * 10) / 10;

    let energy01 = 0.45;
    if (analysis && analysis.energyCurve.length > 0) {
      const b0 = Math.min(analysis.energyCurve.length - 1, Math.floor(startSec));
      const b1 = Math.min(analysis.energyCurve.length, Math.max(b0 + 1, Math.ceil(endSec)));
      let sum = 0;
      for (let b = b0; b < b1; b++) sum += analysis.energyCurve[b] ?? 0;
      energy01 = sum / Math.max(1, b1 - b0);
    } else {
      // Musical arc: quiet intro -> build -> high chorus -> reflective bridge -> climax -> soft outro
      const arc = [0.35, 0.48, 0.62, 0.85, 0.52, 0.9, 0.42];
      energy01 = arc[i % arc.length];
    }

    const sec = classifySection(i, segCount, energy01);
    const pool =
      sec.kind === 'chorus'
        ? mood.chorusActions
        : sec.kind === 'bridge'
          ? mood.bridgeActions
          : mood.calmActions;

    let action = pool[i % pool.length];
    if (cast !== 'duo' && (action === 'duo_walk' || action === 'duo_apart')) {
      action = sec.kind === 'bridge' ? 'look_sky' : 'walk_sad';
    }
    if (cast === 'duo' && i === Math.floor(segCount / 2)) {
      action = sec.kind === 'bridge' ? 'duo_apart' : 'duo_walk';
    }

    const mapId = mood.maps[i % mood.maps.length];
    segments.push({
      id: `vclip_seg_${i + 1}`,
      index: i + 1,
      label: sec.label,
      sectionKind: sec.kind,
      startSec,
      endSec,
      energy01: Math.round(energy01 * 100) / 100,
      mapId,
      action,
      weather: mood.weather,
      colorGrade: mood.colorGrade,
      camera: pickCameraForAction(action, sec.kind, i),
    });
  }

  return segments;
}

export function evaluateBeatPulse(beatTimesSec: readonly number[], timeSec: number): number {
  let latest = -99;
  for (let i = 0; i < beatTimesSec.length; i++) {
    const bt = beatTimesSec[i];
    if (bt > timeSec) break;
    latest = bt;
  }
  const dt = timeSec - latest;
  if (dt < 0 || dt > 0.65) return 0;
  return Math.exp(-dt * 6.5);
}

export function evaluateVClipFrameState(
  config: VClipProjectConfig,
  rawTimeSec: number,
): VClipActiveFrameState {
  const safeDur = Math.max(1, config.durationSec);
  const timeSec = Math.max(0, Math.min(safeDur, rawTimeSec));
  const segs = config.segments;
  let segment = segs[0];
  for (let i = 0; i < segs.length; i++) {
    if (timeSec >= segs[i].startSec && timeSec <= segs[i].endSec) {
      segment = segs[i];
      break;
    }
    if (timeSec > segs[i].endSec) segment = segs[i];
  }

  const segLen = Math.max(0.5, segment.endSec - segment.startSec);
  const segmentProgress01 = Math.max(0, Math.min(1, (timeSec - segment.startSec) / segLen));

  // Subtle dip-to-black crossfade at segment boundaries
  const edgeWindow = 0.55;
  const distToStart = timeSec - segment.startSec;
  const distToEnd = segment.endSec - timeSec;
  let fadeBlack01 = 0;
  if (timeSec < 0.7) {
    fadeBlack01 = 1 - timeSec / 0.7;
  } else if (safeDur - timeSec < 1.2) {
    fadeBlack01 = 1 - (safeDur - timeSec) / 1.2;
  } else if (distToStart < edgeWindow && segment.index > 1) {
    fadeBlack01 = (1 - distToStart / edgeWindow) * 0.65;
  } else if (distToEnd < edgeWindow && segment.index < segs.length) {
    fadeBlack01 = (1 - distToEnd / edgeWindow) * 0.65;
  }

  let titleCardAlpha = 0;
  if (config.showTitleCard && timeSec >= 0.4 && timeSec <= 5.4) {
    if (timeSec < 1.4) titleCardAlpha = timeSec - 0.4;
    else if (timeSec > 4.2) titleCardAlpha = Math.max(0, (5.4 - timeSec) / 1.2);
    else titleCardAlpha = 1;
  }

  const introLocked = isIntroTestActiveAt(config, segment);
  const chaos = introLocked ? null : resolveVClipChaosSlot(config, timeSec);
  const effSegment = introLocked
    ? applyIntroTestOverride(segment, config)
    : chaos
      ? {
          ...segment,
          mapId: chaos.mapId,
          worldMapId: chaos.worldMapId,
          setpieceId: chaos.setpieceId,
          action: chaos.action,
          weather: chaos.weather,
          colorGrade: chaos.colorGrade,
          camera: chaos.camera,
        }
      : segment;
  const effProgress01 = chaos ? chaos.slotProgress01 : segmentProgress01;
  const effFade01 = chaos ? Math.max(fadeBlack01, chaos.cutFlash01) : fadeBlack01;

  const beatPulse01 = evaluateBeatPulse(config.beatTimesSec, timeSec);
  const audioBands = config.audioReactive === false
    ? { bass: 0, mid: 0, treble: 0 }
    : sampleAudioBands(config.multiBand, beatPulse01, timeSec, config.bpm, effSegment.energy01);

  const sponsorCfg = normalizeVClipSponsorSettings(config.sponsor);
  return {
    timeSec,
    segment: effSegment,
    segmentProgress01: effProgress01,
    fadeBlack01: Math.max(0, Math.min(1, effFade01)),
    beatPulse01,
    audioBands,
    activeLyric: findActiveLyricLine(config.lyrics, timeSec),
    titleCardAlpha: Math.max(0, Math.min(1, titleCardAlpha)),
    sponsorLowerThirdAlpha: evaluateSponsorLowerThirdAlpha(timeSec, safeDur, sponsorCfg.enabled && sponsorCfg.showLowerThird),
    sponsorEndSlateAlpha: evaluateSponsorEndSlateAlpha(timeSec, safeDur, sponsorCfg.enabled && sponsorCfg.showEndSlate),
  };
}
