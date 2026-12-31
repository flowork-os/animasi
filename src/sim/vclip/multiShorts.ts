import { hashSongSeed } from './director.ts';
import type {
  VClipAction,
  VClipCameraStyle,
  VClipCastMode,
  VClipColorGrade,
  VClipMapId,
  VClipProjectConfig,
  VClipSectionKind,
  VClipSegment,
  VClipWeather,
} from './types.ts';

export type VClipShortKind = 'hook' | 'chorus' | 'bridge';

export interface VClipMultiShortPlan {
  id: string;
  kind: VClipShortKind;
  title: string;
  startSec: number;
  endSec: number;
  durationSec: number;
  teaserText: string;
  ctaText: string;
  uniqueSeed: number;
}

/**
 * Generates up to 3 distinct vertical 9:16 Shorts windows per music video
 * (Hook Teaser, Peak Chorus, Bridge/Outro) with 1.5s lyric hook & outro CTA bridge.
 */
export function generateMultiShortsPlans(
  config: VClipProjectConfig,
  chorusStartSec: number,
  chorusEndSec: number,
): VClipMultiShortPlan[] {
  const dur = Math.max(20, Math.round(config.durationSec));
  const baseSeed = (config.director?.seed ?? hashSongSeed(config.title)) >>> 0;
  const pickTeaser = (t0: number, fallback: string): string => {
    const found = config.lyrics.find((l) => l.endSec >= t0 && l.startSec <= t0 + 18) ?? config.lyrics[0];
    return (found?.text ?? fallback).trim().slice(0, 64);
  };

  const clampWin = (start: number, targetLen: number): { s: number; e: number } => {
    const len = Math.max(12, Math.min(dur, targetLen));
    const s = Math.max(0, Math.min(dur - len, Math.round(start)));
    return { s, e: Math.min(dur, s + len) };
  };

  const hook = clampWin(Math.min(4, dur * 0.04), 24);
  const chorusRawLen = Math.max(18, Math.min(36, Math.round(chorusEndSec - chorusStartSec)));
  const chorus = clampWin(chorusStartSec, chorusRawLen);
  const bridge = clampWin(dur * 0.62, 24);

  return [
    {
      id: 'short_hook',
      kind: 'hook',
      title: 'Hook Teaser',
      startSec: hook.s,
      endSec: hook.e,
      durationSec: hook.e - hook.s,
      teaserText: pickTeaser(hook.s, config.title),
      ctaText: 'Tonton Full MV • Subscribe',
      uniqueSeed: (baseSeed ^ 0x11a5) >>> 0,
    },
    {
      id: 'short_chorus',
      kind: 'chorus',
      title: 'Peak Chorus',
      startSec: chorus.s,
      endSec: chorus.e,
      durationSec: chorus.e - chorus.s,
      teaserText: pickTeaser(chorus.s, 'Bagian Paling Ngena'),
      ctaText: 'Full MV di Channel • Follow',
      uniqueSeed: (baseSeed ^ 0x33b7) >>> 0,
    },
    {
      id: 'short_bridge',
      kind: 'bridge',
      title: 'Bridge & Outro',
      startSec: bridge.s,
      endSec: bridge.e,
      durationSec: bridge.e - bridge.s,
      teaserText: pickTeaser(bridge.s, 'Ending Bikin Merinding'),
      ctaText: 'Simpan & Subscribe untuk Lagu Baru',
      uniqueSeed: (baseSeed ^ 0x77d9) >>> 0,
    },
  ];
}

interface LyricSceneRule {
  re: RegExp;
  mapId: VClipMapId;
  worldMapId: string;
  colorGrade: VClipColorGrade;
  weather: VClipWeather;
  action: VClipAction;
  duoAction?: VClipAction;
  camera: VClipCameraStyle;
  energy01: number;
}

const LYRIC_RULES: readonly LyricSceneRule[] = [
  { re: /\b(hujan|air mata|menangis|badai|rain|cry|tear|storm)\b/i, mapId: 'kota_terbengkalai', worldMapId: 'salju', colorGrade: 'sad_rain_blue', weather: 'rain_soft', action: 'walk_sad', duoAction: 'duo_apart', camera: 'dolly_push', energy01: 0.48 },
  { re: /\b(mobil|melaju|kota|neon|jalan|lampu|drive|car|city|street|night)\b/i, mapId: 'kota_cyberpunk', worldMapId: 'kota_cyberpunk', colorGrade: 'cyber_neon', weather: 'lantern_rise', action: 'drive_cruise', camera: 'cockpit_hood', energy01: 0.78 },
  { re: /\b(senja|hangat|sakura|kenangan|sunset|warm|memory|flower|spring)\b/i, mapId: 'lembah_sakura', worldMapId: 'lembah_sakura', colorGrade: 'warm_sunset', weather: 'sakura_petals', action: 'sway_sing', duoAction: 'duo_walk', camera: 'diagonal_flyby', energy01: 0.72 },
  { re: /\b(sunyi|malam|rindu|bangku|sepi|alone|bench|quiet|miss)\b/i, mapId: 'salju', worldMapId: 'hutan_kunang', colorGrade: 'sad_rain_blue', weather: 'snow_drift', action: 'sit_think', camera: 'over_shoulder', energy01: 0.36 },
  { re: /\b(cerah|pagi|cahaya|indah|bebas|lari|light|morning|free|run|happy)\b/i, mapId: 'pesisir', worldMapId: 'pesisir', colorGrade: 'clean_daylight', weather: 'dust_golden', action: 'run_dramatic', duoAction: 'duo_walk', camera: 'crane_reveal', energy01: 0.88 },
];

const FALLBACK_CAMS: readonly VClipCameraStyle[] = ['wide_establishing', 'side_track', 'dolly_push', 'diagonal_flyby', 'crane_reveal', 'low_hero'];

/**
 * Deterministic offline Lyric-to-Storyboard Director (works 100% client-side,
 * zero API key required): maps each lyric phrase's emotional keywords to real
 * maps, weather, color grade, action, and varied camera choreography.
 */
export function analyzeLyricsToStoryboard(
  rawLyrics: string,
  durationSec: number,
  cast: VClipCastMode,
): VClipSegment[] {
  const safeDur = Math.max(20, Math.round(durationSec));
  const lines = rawLyrics
    .split(/\r?\n/)
    .map((l) => l.replace(/\[[^\]]+\]/g, '').trim())
    .filter((l) => l.length > 2)
    .slice(0, 8);
  const effectiveLines = lines.length >= 3 ? lines : ['Malam sepi', 'Melaju di kota neon', 'Senja hangat kembali', 'Pagi cerah bebas'];
  const segDur = safeDur / effectiveLines.length;

  return effectiveLines.map((line, i) => {
    const startSec = Math.round(i * segDur * 10) / 10;
    const endSec = i === effectiveLines.length - 1 ? safeDur : Math.round((i + 1) * segDur * 10) / 10;
    const matched = LYRIC_RULES.find((r) => r.re.test(line));
    const isLast = i === effectiveLines.length - 1;
    const sectionKind: VClipSectionKind = i === 0 ? 'intro' : isLast ? 'outro' : matched && matched.energy01 >= 0.72 ? 'chorus' : i === effectiveLines.length - 2 ? 'bridge' : 'verse';
    const action: VClipAction = matched
      ? (cast === 'duo' && matched.duoAction ? matched.duoAction : matched.action)
      : (cast === 'duo' && i % 2 === 1 ? 'duo_walk' : i % 2 === 0 ? 'walk_normal' : 'sway_sing');
    const camera: VClipCameraStyle = matched ? matched.camera : FALLBACK_CAMS[i % FALLBACK_CAMS.length];

    return {
      id: `vclip_lyric_dir_${i + 1}`,
      index: i + 1,
      label: line.split(/\s+/).slice(0, 3).join(' '),
      sectionKind,
      startSec,
      endSec: Math.max(startSec + 2, endSec),
      energy01: matched?.energy01 ?? (0.45 + (i % 3) * 0.16),
      mapId: matched?.mapId ?? (i % 2 === 0 ? 'pesisir' : 'lembah_sakura'),
      worldMapId: matched?.worldMapId ?? (i % 2 === 0 ? 'pesisir' : 'lembah_sakura'),
      action,
      weather: matched?.weather ?? 'dust_golden',
      colorGrade: matched?.colorGrade ?? 'warm_sunset',
      camera,
    };
  });
}
