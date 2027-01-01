import { resolveChaosScenePlan, resolveVClipChaosSlot } from './chaosDirector.ts';
import { extractRoleSequence } from './sceneSelector.ts';
import type { VClipActiveFrameState, VClipCameraStyle, VClipProjectConfig } from './types.ts';
import type { VClipSetpieceId } from './worldCatalog.ts';

export type VClipVisualStyleId = 'cinematic_clean' | 'film_35mm' | 'vhs_90s' | 'anime_soft' | 'watercolor_pastel' | 'noir_film';
export type VClipTypographyStyleId = 'cinema_serif' | 'editorial_mag' | 'jp_vertical' | 'bold_chorus';
export type VClipTransitionStyleId = 'dip_black' | 'light_leak' | 'shutter_flash' | 'whip_blur';
export type VClipFabricPatternId = 'solid' | 'pinstripe' | 'gradient' | 'colorblock' | 'plaid';

export interface VClipDirectorSettings {
  seed: number;
  visualStyle: VClipVisualStyleId;
  typographyStyle: VClipTypographyStyleId;
  transitionStyle: VClipTransitionStyleId;
  timeProgression: boolean;
  multiCamCuts: boolean;
  flashbackEnabled: boolean;
  flashbackSetpieceId: VClipSetpieceId;
  microEventsEnabled: boolean;
  wardrobePattern: VClipFabricPatternId;
  chaosMode4s?: boolean;
  chaosIntervalSec?: number;
}

export const VCLIP_VISUAL_STYLES: readonly { id: VClipVisualStyleId; label: string }[] = [
  { id: 'cinematic_clean', label: 'Sinematik Bersih' },
  { id: 'film_35mm', label: 'Film Analog 35mm' },
  { id: 'vhs_90s', label: 'VHS Nostalgia 90an' },
  { id: 'anime_soft', label: 'Anime Lembut' },
  { id: 'watercolor_pastel', label: 'Watercolor Pastel' },
  { id: 'noir_film', label: 'Noir Kontras Tinggi' },
];

export const VCLIP_TYPOGRAPHY_STYLES: readonly { id: VClipTypographyStyleId; label: string }[] = [
  { id: 'cinema_serif', label: 'Bioskop Serif' },
  { id: 'editorial_mag', label: 'Editorial Majalah' },
  { id: 'jp_vertical', label: 'Vertikal MV Jepang' },
  { id: 'bold_chorus', label: 'Display Chorus Besar' },
];

export const VCLIP_TRANSITION_STYLES: readonly { id: VClipTransitionStyleId; label: string }[] = [
  { id: 'dip_black', label: 'Dip to Black' },
  { id: 'light_leak', label: 'Light Leak Hangat' },
  { id: 'shutter_flash', label: 'Shutter Flash' },
  { id: 'whip_blur', label: 'Whip Pan Soft' },
];

export const VCLIP_FABRIC_PATTERNS: readonly { id: VClipFabricPatternId; label: string }[] = [
  { id: 'solid', label: 'Polos Halus' },
  { id: 'pinstripe', label: 'Garis Tipis' },
  { id: 'gradient', label: 'Gradasi Warna' },
  { id: 'colorblock', label: 'Blok Kerah' },
  { id: 'plaid', label: 'Kotak Lembut' },
];

export const DEFAULT_VCLIP_DIRECTOR_SETTINGS: VClipDirectorSettings = {
  seed: 202601, visualStyle: 'cinematic_clean', typographyStyle: 'cinema_serif', transitionStyle: 'light_leak',
  timeProgression: true, multiCamCuts: true, flashbackEnabled: true, flashbackSetpieceId: 'night_cafe',
  microEventsEnabled: true, wardrobePattern: 'solid', chaosMode4s: true, chaosIntervalSec: 4,
};

const FLASHBACK_POOL: readonly VClipSetpieceId[] = ['night_cafe', 'train_sunset', 'bedroom_window', 'wooden_pier', 'acoustic_stage', 'rooftop_rain'];
const WALK_CAMS: readonly VClipCameraStyle[] = ['wide_establishing', 'side_track', 'dolly_push', 'low_hero', 'crane_reveal', 'over_shoulder', 'diagonal_flyby', 'orbit_chorus'];
const CAR_CAMS: readonly VClipCameraStyle[] = ['car_side_rig', 'cockpit_hood', 'wide_establishing', 'low_hero', 'diagonal_flyby', 'crane_reveal'];

export function hashSongSeed(input: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h || 202601;
}

export function createSeededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function buildUniqueDirectorSettings(seed: number): VClipDirectorSettings {
  const rng = createSeededRng(seed);
  const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(rng() * arr.length) % arr.length];
  return {
    seed: seed >>> 0,
    visualStyle: pick(VCLIP_VISUAL_STYLES).id,
    typographyStyle: pick(VCLIP_TYPOGRAPHY_STYLES).id,
    transitionStyle: pick(VCLIP_TRANSITION_STYLES).id,
    timeProgression: rng() > 0.15,
    multiCamCuts: true,
    flashbackEnabled: rng() > 0.1,
    flashbackSetpieceId: pick(FLASHBACK_POOL),
    microEventsEnabled: true,
    wardrobePattern: pick(VCLIP_FABRIC_PATTERNS).id,
    chaosMode4s: true,
    chaosIntervalSec: 4,
  };
}

export interface VClipDirectorFrameState {
  activeCamera: VClipCameraStyle;
  sunAzimuthRad: number;
  sunElevY: number;
  timeOfDayFactor01: number; // 0 = start of song, 1 = end
  isFlashback: boolean;
  flashbackAlpha: number;
  isDuoInterlude?: boolean;
  effectiveSetpieceId: VClipSetpieceId | undefined;
  microEvent: {
    birdFlock01: number; // 0 = inactive, >0..1 active progress across sky
    lampFlickerMul: number; // 1 = normal, <1 brief cinematic flicker
    flareSweep01: number; // 0..1 warm lens flare sweep during peak moment
  };
  licensePlateCode: string;
  visualStyle: VClipVisualStyleId;
  transitionStyle: VClipTransitionStyleId;
  chaosActive: boolean;
  slotIndex: number;
  slotProgress01: number;
}

export function evaluateDirectorFrame(
  config: VClipProjectConfig,
  frame: VClipActiveFrameState,
): VClipDirectorFrameState {
  const dir = config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS;
  const rng = createSeededRng(dir.seed);
  const dur = Math.max(10, config.durationSec);
  const songP = Math.max(0, Math.min(1, frame.timeSec / dur));
  const chaos = resolveVClipChaosSlot(config, frame.timeSec);
  const seg = frame.segment;
  const isCar = seg.action === 'drive_cruise' || seg.action === 'car_window_view';

  // 1) Multi-cam human-edited cut rhythm synced to ~6s / beat-aware window inside segments
  // When 4-second Chaos mode is active, the chaos slot already picks a fresh distinct camera every 4s.
  let activeCamera: VClipCameraStyle = chaos ? chaos.camera : seg.camera;
  if (!chaos && dir.multiCamCuts) {
    const cutLen = seg.energy01 > 0.7 ? 3.8 : 5.6;
    const subIdx = Math.floor(Math.max(0, frame.timeSec - seg.startSec) / cutLen);
    if (subIdx > 0) {
      const pool = isCar ? CAR_CAMS : WALK_CAMS;
      const offset = Math.floor(rng() * pool.length);
      activeCamera = pool[(subIdx + seg.index + offset) % pool.length];
    }
  }

  // 2) Sun angle & Time-of-Day arc across song progression
  const baseAz = rng() * Math.PI * 1.4 - Math.PI * 0.7;
  const sunAzimuthRad = dir.timeProgression ? baseAz + songP * 1.15 : baseAz;
  const sunElevY = dir.timeProgression ? 13 - songP * 7.5 : 11;

  // 3) Dual-timeline 2.6s memory flashback around ~62% of song (usually bridge/mid)
  const fbStart = dur * 0.61;
  const fbDur = Math.min(3.2, Math.max(1.8, dur * 0.035));
  const inFbWindow = dir.flashbackEnabled && frame.timeSec >= fbStart && frame.timeSec <= fbStart + fbDur;
  const fbSetpiece: VClipSetpieceId | undefined = inFbWindow
    ? (dir.flashbackSetpieceId === seg.setpieceId ? 'bedroom_window' : dir.flashbackSetpieceId)
    : seg.setpieceId;
  const fbEdge = inFbWindow ? Math.min(frame.timeSec - fbStart, fbStart + fbDur - frame.timeSec) : 0;
  const flashbackAlpha = inFbWindow ? Math.max(0, Math.min(1, fbEdge / 0.35)) : 0;

  // 4) Micro-storyteller once-per-song events
  let birdFlock01 = 0;
  let lampFlickerMul = 1;
  let flareSweep01 = 0;
  if (dir.microEventsEnabled) {
    const birdStart = dur * (0.28 + rng() * 0.14);
    const birdDur = 6.5;
    if (frame.timeSec >= birdStart && frame.timeSec <= birdStart + birdDur) {
      birdFlock01 = (frame.timeSec - birdStart) / birdDur;
    }
    const flStart = dur * 0.12;
    if (frame.timeSec >= flStart && frame.timeSec <= flStart + 1.8) {
      const p = (frame.timeSec - flStart) / 1.8;
      lampFlickerMul = 1 - Math.sin(p * Math.PI) * 0.28;
    }
    const flareStart = dur * 0.48;
    const flareDur = 2.6;
    if (frame.timeSec >= flareStart && frame.timeSec <= flareStart + flareDur) {
      flareSweep01 = Math.sin(((frame.timeSec - flareStart) / flareDur) * Math.PI);
    }
  }

  // 5) Seeded vehicle license plate micro-identity
  const digits = String(1000 + (dir.seed % 8999));
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const c1 = letters[dir.seed % letters.length];
  const c2 = letters[(dir.seed >>> 4) % letters.length];

  return {
    activeCamera,
    sunAzimuthRad,
    sunElevY,
    timeOfDayFactor01: songP,
    isFlashback: inFbWindow,
    flashbackAlpha,
    isDuoInterlude: Boolean(chaos?.isDuoInterlude) || (config.cast !== 'duo' && seg.action.startsWith('duo_')),
    effectiveSetpieceId: fbSetpiece,
    microEvent: { birdFlock01, lampFlickerMul, flareSweep01 },
    licensePlateCode: `${c1}${c2}-${digits}`,
    visualStyle: chaos ? chaos.visualStyle : dir.visualStyle,
    transitionStyle: chaos ? chaos.transitionStyle : dir.transitionStyle,
    chaosActive: Boolean(chaos),
    slotIndex: chaos ? chaos.slotIndex : 0,
    slotProgress01: chaos ? chaos.slotProgress01 : frame.segmentProgress01,
  };
}

export function buildVClipFingerprint(config: VClipProjectConfig): string {
  const dir = config.director ?? DEFAULT_VCLIP_DIRECTOR_SETTINGS;
  const s0 = config.segments[0];
  const plan = dir.chaosMode4s ? resolveChaosScenePlan(config) : [];
  const roleSeq = plan.length > 0 ? extractRoleSequence(plan) : 'manual';
  const openAct = plan[0]?.actionId || s0?.action || 'walk_normal';
  const firstDuo = plan.find((p) => p.role === 'memory_duo')?.actionId || 'none';
  return [
    s0?.worldMapId || s0?.mapId || 'default', s0?.setpieceId || 'none',
    s0?.colorGrade || 'sad_rain_blue', config.entityVehicleId || config.vehicleId || 'sedan',
    config.girlStyle.outfitId || 'coat', dir.visualStyle, dir.typographyStyle,
    dir.transitionStyle, dir.wardrobePattern, dir.flashbackSetpieceId,
    roleSeq, openAct, firstDuo,
  ].join('|');
}

export function computeVClipUniquenessScore(
  config: VClipProjectConfig,
  previousFingerprints: readonly string[] = [],
): { fingerprint: string; score01: number; percent: number } {
  const fp = buildVClipFingerprint(config);
  const parts = fp.split('|');
  if (previousFingerprints.length === 0) {
    return { fingerprint: fp, score01: 0.96, percent: 96 };
  }
  let maxOverlap = 0;
  for (const prev of previousFingerprints) {
    const p = prev.split('|');
    let same = 0;
    for (let i = 0; i < Math.min(parts.length, p.length); i++) if (parts[i] === p[i]) same++;
    maxOverlap = Math.max(maxOverlap, same / Math.max(1, parts.length));
  }
  const score01 = Math.max(0.05, Math.min(1, 1 - maxOverlap * 0.85));
  return { fingerprint: fp, score01, percent: Math.round(score01 * 100) };
}
