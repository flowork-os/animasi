import {
  createSeededRng,
  shuffleWithRng,
  type EduColorSwatch,
  type EpisodeLang,
  type EpisodeSpec,
} from '../eduAutoDirector.ts';
import type { AutoEduPhase } from '../eduPhaseMachine.ts';
import { CREATURE_SOUND_LIST } from '../animalSoundSynth.ts';

export type SoundQuizFamily =
  | 'bird'
  | 'animal'
  | 'wild_animal'
  | 'emergency'
  | 'heavy_diesel'
  | 'tank'
  | 'speed'
  | 'air_sea'
  | 'character';

export type SoundQuizTheme = 'mixed' | 'animals_birds' | 'vehicles_heroes';

/**
 * Asset IDs verified to have REAL recorded MP3 files inside canonical folders:
 * - `public/sfx/hewan_sfx/<assetId>/01.mp3` (16 animals & birds)
 * - `public/sfx/kendaraan_sfx/<assetId>/01.mp3` (24 powered vehicles/aircraft/boats/tanks/tractors)
 * - `public/sfx/aksi/monster_titan/01.mp3` (1 monster roar)
 * Tebak Suara! STRICTLY selects ONLY from these IDs so players never hear harsh oscillator synths.
 */
export const REAL_SFX_ASSET_IDS: ReadonlySet<string> = new Set<string>([
  // Birds (6)
  'songbird', 'rooster', 'duck', 'owl', 'crow', 'chick',
  // Farm & Pet Animals (6)
  'cow', 'dog', 'horse', 'sheep', 'cat', 'frog',
  // Wild Animals (4)
  'lion', 'elephant', 'wolf', 'monkey',
  // Emergency Sirens (3)
  'ambulance', 'police_car', 'fire_truck',
  // Speed, SUV, Pickup & Motorcycle (6)
  'sport_car', 'supercar_svj', 'suv_g63', 'suv_offroad', 'pickup_raptor', 'gank_motor',
  // Heavy Diesel, Monster Truck & Tractor (6)
  'city_bus', 'cargo_truck', 'dump_truck', 'monster_truck', 'farm_tractor', 'heavy_tractor',
  // Tanks (5)
  'tank_mini', 'tank_abrams', 'tank_leopard', 'tank_merkava', 'tank_t90',
  // Air & Sea (4)
  'helicopter', 'light_jet', 'prop_plane', 'kapal_laut',
  // Monster (1)
  'monster_titan',
]);

export interface SoundQuizActorMeta {
  assetId: string;
  labelId: string;
  labelEn: string;
  family: SoundQuizFamily;
  emoji: string;
  hasVoiceClip: boolean;
  /** True when backed by a real recorded MP3 in canonical `hewan_sfx/`, `kendaraan_sfx/`, or `aksi/monster_titan/`. */
  hasRealSfx: boolean;
  /** True when the gate displays a real 3D model from `src/objects/`; false uses a 3D painted medallion standee. */
  has3dRig: boolean;
  /** Accent hex used for painted standee medallions & badges. */
  badgeColor?: string;
  /** Playful sound hint text shown on reveal for birds/animals. */
  soundHintId?: string;
  soundHintEn?: string;
}

const VEHICLE_AND_HERO_ACTORS: SoundQuizActorMeta[] = [
  // Emergency (3)
  { assetId: 'ambulance', labelId: 'Ambulans', labelEn: 'Ambulance', family: 'emergency', emoji: '🚑', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('ambulance'), has3dRig: true },
  { assetId: 'police_car', labelId: 'Mobil Polisi', labelEn: 'Police Car', family: 'emergency', emoji: '🚓', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('police_car'), has3dRig: true },
  { assetId: 'fire_truck', labelId: 'Truk Pemadam', labelEn: 'Fire Truck', family: 'emergency', emoji: '🚒', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('fire_truck'), has3dRig: true },
  // Speed & SUV (6)
  { assetId: 'sport_car', labelId: 'Mobil Sport', labelEn: 'Sport Car', family: 'speed', emoji: '🏎️', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('sport_car'), has3dRig: true },
  { assetId: 'supercar_svj', labelId: 'Supercar SVJ', labelEn: 'Supercar SVJ', family: 'speed', emoji: '🔥', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('supercar_svj'), has3dRig: true },
  { assetId: 'suv_g63', labelId: 'G-Class AMG', labelEn: 'G-Class AMG', family: 'speed', emoji: '🚙', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('suv_g63'), has3dRig: true },
  { assetId: 'suv_offroad', labelId: 'SUV Off-Road', labelEn: 'Off-Road SUV', family: 'speed', emoji: '🛞', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('suv_offroad'), has3dRig: true },
  { assetId: 'pickup_raptor', labelId: 'Pickup Raptor', labelEn: 'Pickup Raptor', family: 'speed', emoji: '🛻', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('pickup_raptor'), has3dRig: true },
  { assetId: 'gank_motor', labelId: 'Motor Gank', labelEn: 'Motorcycle', family: 'speed', emoji: '🏍️', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('gank_motor'), has3dRig: true },
  // Heavy diesel & tractors (6 — trailers excluded from solo sound quiz)
  { assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', family: 'heavy_diesel', emoji: '🚌', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('city_bus'), has3dRig: true },
  { assetId: 'cargo_truck', labelId: 'Truk Kargo', labelEn: 'Cargo Truck', family: 'heavy_diesel', emoji: '🚚', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('cargo_truck'), has3dRig: true },
  { assetId: 'dump_truck', labelId: 'Truk Dump', labelEn: 'Dump Truck', family: 'heavy_diesel', emoji: '🚛', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('dump_truck'), has3dRig: true },
  { assetId: 'monster_truck', labelId: 'Truk Monster', labelEn: 'Monster Truck', family: 'heavy_diesel', emoji: '💥', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('monster_truck'), has3dRig: true },
  { assetId: 'farm_tractor', labelId: 'Traktor Pertanian', labelEn: 'Farm Tractor', family: 'heavy_diesel', emoji: '🚜', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('farm_tractor'), has3dRig: true },
  { assetId: 'heavy_tractor', labelId: 'Traktor Berat', labelEn: 'Heavy Tractor', family: 'heavy_diesel', emoji: '🏗️', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('heavy_tractor'), has3dRig: true },
  // Tanks (5)
  { assetId: 'tank_mini', labelId: 'Tank Mini', labelEn: 'Mini Tank', family: 'tank', emoji: '🪖', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('tank_mini'), has3dRig: true },
  { assetId: 'tank_abrams', labelId: 'Tank Abrams', labelEn: 'Abrams Tank', family: 'tank', emoji: '🛡️', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('tank_abrams'), has3dRig: true },
  { assetId: 'tank_leopard', labelId: 'Tank Leopard', labelEn: 'Leopard Tank', family: 'tank', emoji: '🛡️', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('tank_leopard'), has3dRig: true },
  { assetId: 'tank_merkava', labelId: 'Tank Merkava', labelEn: 'Merkava Tank', family: 'tank', emoji: '🛡️', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('tank_merkava'), has3dRig: true },
  { assetId: 'tank_t90', labelId: 'Tank T-90M', labelEn: 'T-90M Tank', family: 'tank', emoji: '🛡️', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('tank_t90'), has3dRig: true },
  // Air & Sea (4)
  { assetId: 'helicopter', labelId: 'Helikopter', labelEn: 'Helicopter', family: 'air_sea', emoji: '🚁', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('helicopter'), has3dRig: true },
  { assetId: 'light_jet', labelId: 'Jet Ringan', labelEn: 'Light Jet', family: 'air_sea', emoji: '✈️', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('light_jet'), has3dRig: true },
  { assetId: 'prop_plane', labelId: 'Pesawat Baling-Baling', labelEn: 'Prop Plane', family: 'air_sea', emoji: '🛩️', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('prop_plane'), has3dRig: true },
  { assetId: 'kapal_laut', labelId: 'Kapal Laut', labelEn: 'Sea Ship', family: 'air_sea', emoji: '🚢', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('kapal_laut'), has3dRig: true },
  // Characters (9)
  { assetId: 'citizen', labelId: 'Superhero Petir', labelEn: 'Thunder Hero', family: 'character', emoji: '⚡', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('citizen'), has3dRig: true },
  { assetId: 'monster_titan', labelId: 'Monster Raksasa', labelEn: 'Titan Monster', family: 'character', emoji: '👹', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('monster_titan'), has3dRig: true },
  { assetId: 'ninja_unit', labelId: 'Ninja Katana', labelEn: 'Ninja Katana', family: 'character', emoji: '🥷', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('ninja_unit'), has3dRig: true },
  { assetId: 'penjaga_lampion', labelId: 'Penjaga Lampion', labelEn: 'Lantern Guardian', family: 'character', emoji: '🏮', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('penjaga_lampion'), has3dRig: true },
  { assetId: 'penjelajah_aurora', labelId: 'Penjelajah Aurora', labelEn: 'Aurora Explorer', family: 'character', emoji: '❄️', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('penjelajah_aurora'), has3dRig: true },
  { assetId: 'roblox_avatar', labelId: 'Karakter Roblox', labelEn: 'Block Hero', family: 'character', emoji: '🧱', hasVoiceClip: false, hasRealSfx: REAL_SFX_ASSET_IDS.has('roblox_avatar'), has3dRig: true },
  { assetId: 'robot_unit', labelId: 'RoboCop Cyber', labelEn: 'Cyber Robot', family: 'character', emoji: '🤖', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('robot_unit'), has3dRig: true },
  { assetId: 'satria_bintang', labelId: 'Satria Bintang', labelEn: 'Star Knight', family: 'character', emoji: '⭐', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('satria_bintang'), has3dRig: true },
  { assetId: 'siluman_rubah', labelId: 'Kitsune Cahaya', labelEn: 'Light Kitsune', family: 'character', emoji: '🦊', hasVoiceClip: true, hasRealSfx: REAL_SFX_ASSET_IDS.has('siluman_rubah'), has3dRig: true },
];

const CREATURE_ACTORS: SoundQuizActorMeta[] = CREATURE_SOUND_LIST.map((c) => ({
  assetId: c.assetId,
  labelId: c.labelId,
  labelEn: c.labelEn,
  family: c.family,
  emoji: c.emoji,
  hasVoiceClip: c.hasVoiceClip,
  hasRealSfx: REAL_SFX_ASSET_IDS.has(c.assetId),
  has3dRig: c.has3dRig,
  badgeColor: c.badgeColor,
  soundHintId: c.soundTextId,
  soundHintEn: c.soundTextEn,
}));

/**
 * Full 49-actor catalog (41 backed by real MP3 recordings in canonical SFX folders).
 */
export const SOUND_QUIZ_ACTORS: SoundQuizActorMeta[] = [
  ...CREATURE_ACTORS,
  ...VEHICLE_AND_HERO_ACTORS,
];

export const SOUND_QUIZ_ACTOR_MAP = new Map(SOUND_QUIZ_ACTORS.map((a) => [a.assetId, a]));

/**
 * Returns ONLY actors verified to have real recorded MP3 audio files (`hasRealSfx === true`)
 * so Tebak Suara! never plays fake oscillator beeps.
 */
export function getSoundQuizPool(theme: SoundQuizTheme = 'mixed'): SoundQuizActorMeta[] {
  const realOnly = SOUND_QUIZ_ACTORS.filter((a) => a.hasRealSfx);
  if (theme === 'animals_birds') {
    return realOnly.filter(
      (a) => a.family === 'bird' || a.family === 'animal' || a.family === 'wild_animal',
    );
  }
  if (theme === 'vehicles_heroes') {
    return realOnly.filter(
      (a) => a.family !== 'bird' && a.family !== 'animal' && a.family !== 'wild_animal',
    );
  }
  return realOnly;
}

export type GuessSoundLanePreset =
  | 'center'
  | 'left_edge'
  | 'right_edge'
  | 'diagonal_left'
  | 'diagonal_right';

export const ALL_GUESS_SOUND_LANE_PRESETS: GuessSoundLanePreset[] = [
  'center',
  'left_edge',
  'right_edge',
  'diagonal_left',
  'diagonal_right',
];

export interface GuessSoundVec2 {
  x: number;
  z: number;
}

export interface GuessSoundGateSpec {
  slotIndex: 0 | 1 | 2;
  actor: SoundQuizActorMeta;
  color: EduColorSwatch;
  isWinner: boolean;
  /** Legacy X offset retained for layout math compatibility. */
  localX: number;
}

export interface GuessSoundRound {
  roundIndex: number;
  winnerSlot: 0 | 1 | 2;
  winner: SoundQuizActorMeta;
  /** Color swatch painted onto this round's Mystery Garage bay. */
  garageColor: EduColorSwatch;
  /** 3 distinct-family name quiz choices shown while the actor stops at the garage. */
  gates: [GuessSoundGateSpec, GuessSoundGateSpec, GuessSoundGateSpec];
  promptText: string;
  /** Randomized lane archetype used by this episode (never stuck only in center). */
  lanePreset: GuessSoundLanePreset;
  /** World-space lane approach start point (passes sponsor reklame before reaching garage). */
  approachPos: GuessSoundVec2;
  /** World-space anchor where the existing reklame billboard engine mounts the sponsor ad. */
  adAnchorPos: GuessSoundVec2;
  /** World-space center point where the actor STOPS right inside/in front of the Mystery Garage. */
  stopPos: GuessSoundVec2;
  /** World-space exit point ahead of the garage for the joyful roll-out after reveal. */
  exitPos: GuessSoundVec2;
  /** Facing yaw matching `Math.atan2(-fx, -fz)` convention used by Mode Eja & adBillboards. */
  headingRotY: number;
  /** Preferred camera shoulder side (+1 right, -1 left) so shots vary across episodes & rounds. */
  cameraSide: 1 | -1;
}

export interface GuessSoundEpisodePlan {
  seedCode: string;
  title: string;
  badge: string;
  lang: EpisodeLang;
  theme: SoundQuizTheme;
  mapId: string;
  timeOfDay: string;
  weather: string;
  lanePreset: GuessSoundLanePreset;
  terrainSize: number;
  headingRotY: number;
  forwardDir: GuessSoundVec2;
  rounds: GuessSoundRound[];
  /** Midpoint center X/Z of the randomized route lane in world space. */
  stageCenter: GuessSoundVec2;
}

export interface GuessSoundHudSnapshot {
  active: boolean;
  phase: AutoEduPhase;
  lang: EpisodeLang;
  seedCode: string;
  title: string;
  badge: string;
  mapId: string;
  lanePreset: GuessSoundLanePreset;
  roundIndex: number;
  roundCount: number;
  countdownValue: 0 | 1 | 2 | 3;
  winnerSlot: 0 | 1 | 2;
  winnerLabel: string;
  winnerEmoji: string;
  winnerSoundHint?: string;
  stoppedAtGarage: boolean;
  gates: Array<{ slotIndex: number; hex: string; label: string; emoji: string; isWinner: boolean }>;
  progress: number;
}

export const GUESS_SOUND_GATE_SPACING_M = 10.5;
export const GUESS_SOUND_GATE_X_OFFSETS: [number, number, number] = [
  -GUESS_SOUND_GATE_SPACING_M,
  0,
  GUESS_SOUND_GATE_SPACING_M,
];

export function getSoundQuizLabel(actor: SoundQuizActorMeta, lang: EpisodeLang): string {
  return lang === 'en' ? actor.labelEn : actor.labelId;
}

export function getGuessSoundLaneLabel(preset: GuessSoundLanePreset, lang: EpisodeLang): string {
  if (lang === 'en') {
    switch (preset) {
      case 'left_edge': return 'Left Edge';
      case 'right_edge': return 'Right Edge';
      case 'diagonal_left': return 'Diagonal L';
      case 'diagonal_right': return 'Diagonal R';
      default: return 'Center';
    }
  }
  switch (preset) {
    case 'left_edge': return 'Tepi Kiri';
    case 'right_edge': return 'Tepi Kanan';
    case 'diagonal_left': return 'Diagonal Kiri';
    case 'diagonal_right': return 'Diagonal Kanan';
    default: return 'Tengah';
  }
}

/**
 * Computes a randomized, map-safe lane layout for Tebak Suara!
 * Deliberately places tracks on left edge, right edge, diagonal, or slightly shifted center
 * so consecutive videos NEVER look identical or locked to `x = 0`.
 */
export function computeGuessSoundRouteLayout(
  seed: number,
  roundCount: number,
  terrainSize = 220,
): {
  lanePreset: GuessSoundLanePreset;
  headingRotY: number;
  forwardDir: GuessSoundVec2;
  stageCenter: GuessSoundVec2;
  stops: Array<{
    approachPos: GuessSoundVec2;
    adAnchorPos: GuessSoundVec2;
    stopPos: GuessSoundVec2;
    exitPos: GuessSoundVec2;
    headingRotY: number;
    cameraSide: 1 | -1;
  }>;
} {
  const rng = createSeededRng((seed ^ 0x524f5554) >>> 0);
  const safeRounds = Math.max(1, roundCount);
  const safeSize = Math.max(140, terrainSize);
  const half = safeSize / 2;
  const margin = Math.min(28, half * 0.24);
  const maxSpan = Math.max(36, (half - margin) * 2);

  const lanePreset =
    ALL_GUESS_SOUND_LANE_PRESETS[Math.floor(rng() * ALL_GUESS_SOUND_LANE_PRESETS.length)];

  // Direction flip so travel alternates between -Z and +Z (or mirrored diagonals)
  const flipDir = rng() < 0.5 ? 1 : -1;
  let yawDeg = flipDir > 0 ? 0 : 180;
  let lateralM = 0;

  if (lanePreset === 'left_edge') {
    lateralM = -(half * (0.28 + rng() * 0.14));
    yawDeg += (rng() - 0.5) * 10;
  } else if (lanePreset === 'right_edge') {
    lateralM = half * (0.28 + rng() * 0.14);
    yawDeg += (rng() - 0.5) * 10;
  } else if (lanePreset === 'diagonal_left') {
    lateralM = -(half * (0.08 + rng() * 0.12));
    yawDeg += 24 + rng() * 14;
  } else if (lanePreset === 'diagonal_right') {
    lateralM = half * (0.08 + rng() * 0.12);
    yawDeg -= 24 + rng() * 14;
  } else {
    // Center lane still drifts slightly so no two episodes sit on the exact same pixel line
    lateralM = (rng() - 0.5) * half * 0.16;
    yawDeg += (rng() - 0.5) * 8;
  }

  // Convert yaw to forward unit vector matching Three.js -Z front (`headingRotY = atan2(-fx, -fz)`)
  const rad = (yawDeg * Math.PI) / 180;
  const fx = -Math.sin(rad);
  const fz = -Math.cos(rad);
  const rx = -fz; // right-hand perpendicular in XZ
  const rz = fx;
  const headingRotY = Math.atan2(-fx, -fz);

  // Distribute garage stops cleanly inside safe terrain span
  const desiredStep = 36;
  const stepDist =
    safeRounds <= 1
      ? 0
      : Math.min(desiredStep, Math.max(22, (maxSpan - 34) / Math.max(1, safeRounds - 1)));
  const totalTrackLen = stepDist * (safeRounds - 1);
  const startS = -totalTrackLen / 2;

  const clampXZ = (x: number, z: number): GuessSoundVec2 => {
    const limit = Math.max(30, half - 18);
    return {
      x: Number(Math.max(-limit, Math.min(limit, x)).toFixed(2)),
      z: Number(Math.max(-limit, Math.min(limit, z)).toFixed(2)),
    };
  };

  // Clamp lateral shift so even diagonal endpoints stay inside terrain boundaries
  const maxSafeLat = Math.max(0, half - margin - 22);
  const latClamped = Math.max(-maxSafeLat, Math.min(maxSafeLat, lateralM));
  const approachBackDist = 24;
  const adBeforeStopDist = 11.5;
  const exitAheadDist = 16;

  const baseSide: 1 | -1 = rng() < 0.5 ? 1 : -1;
  const stops = Array.from({ length: safeRounds }, (_, i) => {
    const s = startS + i * stepDist;
    const stopPos = clampXZ(rx * latClamped + fx * s, rz * latClamped + fz * s);
    const approachPos = clampXZ(
      stopPos.x - fx * approachBackDist,
      stopPos.z - fz * approachBackDist,
    );
    const adAnchorPos = clampXZ(
      stopPos.x - fx * adBeforeStopDist,
      stopPos.z - fz * adBeforeStopDist,
    );
    const exitPos = clampXZ(
      stopPos.x + fx * exitAheadDist,
      stopPos.z + fz * exitAheadDist,
    );
    const cameraSide: 1 | -1 = i % 2 === 0 ? baseSide : (baseSide * -1 as 1 | -1);
    return {
      approachPos,
      adAnchorPos,
      stopPos,
      exitPos,
      headingRotY,
      cameraSide,
    };
  });

  const stageCenter = {
    x: Number((stops.reduce((acc, st) => acc + st.stopPos.x, 0) / stops.length).toFixed(2)),
    z: Number((stops.reduce((acc, st) => acc + st.stopPos.z, 0) / stops.length).toFixed(2)),
  };

  return {
    lanePreset,
    headingRotY,
    forwardDir: { x: Number(fx.toFixed(4)), z: Number(fz.toFixed(4)) },
    stageCenter,
    stops,
  };
}

/**
 * Picks 2 distractors from DISTINCT sound families (within the chosen theme pool)
 * so the clue sound is always unmistakably clear and varied.
 */
function pickDistinctFamilyTrio(
  winner: SoundQuizActorMeta,
  pool: SoundQuizActorMeta[],
  rng: () => number,
): [SoundQuizActorMeta, SoundQuizActorMeta] {
  const distractors = pool.filter((a) => a.family !== winner.family);
  const shuffled = shuffleWithRng(distractors, rng);
  const first = shuffled[0];
  const secondPool = shuffled.filter((a) => a.family !== first.family);
  const second = secondPool[0] ?? shuffled[1] ?? pool.find((a) => a.assetId !== winner.assetId && a.assetId !== first.assetId)!;
  return [first, second];
}

/**
 * Builds a family-balanced winner rotation so episodes ALWAYS feel diverse (e.g., birds, farm/pet animals,
 * wild animals, emergency sirens, aircraft, vehicles, characters) instead of repeating the same family.
 */
function buildBalancedWinnerOrder(
  pool: SoundQuizActorMeta[],
  roundCount: number,
  rng: () => number,
): SoundQuizActorMeta[] {
  const byFamily = new Map<SoundQuizFamily, SoundQuizActorMeta[]>();
  for (const actor of pool) {
    const arr = byFamily.get(actor.family) ?? [];
    arr.push(actor);
    byFamily.set(actor.family, arr);
  }
  const familyBuckets = new Map<SoundQuizFamily, SoundQuizActorMeta[]>();
  for (const [fam, list] of byFamily.entries()) {
    familyBuckets.set(fam, shuffleWithRng(list, rng));
  }
  const familyOrder = shuffleWithRng([...familyBuckets.keys()], rng);

  const picked: SoundQuizActorMeta[] = [];
  const used = new Set<string>();
  let pass = 0;
  while (picked.length < roundCount && pass < 20) {
    const cycle = pass === 0 ? familyOrder : shuffleWithRng([...familyBuckets.keys()], rng);
    for (const fam of cycle) {
      if (picked.length >= roundCount) break;
      const bucket = familyBuckets.get(fam) ?? [];
      const next = bucket.find((a) => !used.has(a.assetId));
      if (next) {
        used.add(next.assetId);
        picked.push(next);
      }
    }
    pass++;
  }
  const fallback = shuffleWithRng(pool, rng);
  let fIdx = 0;
  while (picked.length < roundCount) {
    picked.push(fallback[fIdx % fallback.length]);
    fIdx++;
  }
  return picked;
}

/** Build a deterministic, anti-duplicate Tebak Suara drive-and-stop garage episode plan. */
export function buildGuessSoundEpisodePlan(
  spec: EpisodeSpec,
  theme: SoundQuizTheme = 'mixed',
  terrainSize = 220,
): GuessSoundEpisodePlan {
  const rng = createSeededRng(spec.seed ^ 0x47555331);
  const roundCount = Math.max(1, spec.roundCount);
  const pool = getSoundQuizPool(theme);
  const winners = buildBalancedWinnerOrder(pool, roundCount, rng);
  const route = computeGuessSoundRouteLayout(spec.seed, roundCount, terrainSize);
  const rounds: GuessSoundRound[] = [];

  for (let i = 0; i < roundCount; i++) {
    const rRng = createSeededRng((spec.roundSeeds[i] ?? (spec.seed + i * 97)) >>> 0);
    const winner = winners[i];
    const [d1, d2] = pickDistinctFamilyTrio(winner, pool, rRng);
    const winnerSlot = ((spec.answerSlots[i] ?? i) % 3) as 0 | 1 | 2;
    const trio: SoundQuizActorMeta[] = [d1, d2];
    const placed: SoundQuizActorMeta[] = [];
    let dIdx = 0;
    for (let s = 0; s < 3; s++) {
      if (s === winnerSlot) placed.push(winner);
      else placed.push(trio[dIdx++]);
    }

    const palette = shuffleWithRng(spec.colors, rRng);
    const garageColor = palette[0] ?? spec.colors[i % spec.colors.length];
    const gates: [GuessSoundGateSpec, GuessSoundGateSpec, GuessSoundGateSpec] = [0, 1, 2].map(
      (slot) => ({
        slotIndex: slot as 0 | 1 | 2,
        actor: placed[slot],
        color: palette[slot % palette.length],
        isWinner: slot === winnerSlot,
        localX: GUESS_SOUND_GATE_X_OFFSETS[slot],
      }),
    ) as [GuessSoundGateSpec, GuessSoundGateSpec, GuessSoundGateSpec];

    const stop = route.stops[i];
    const isCreature =
      winner.family === 'bird' || winner.family === 'animal' || winner.family === 'wild_animal';
    rounds.push({
      roundIndex: i,
      winnerSlot,
      winner,
      garageColor,
      gates,
      promptText:
        spec.lang === 'en'
          ? isCreature
            ? 'Stopped at the garage! Name this bird or animal:'
            : 'Stopped at the garage! What is its name?'
          : isCreature
            ? 'Berhenti di garasi! Siapa nama hewan / burung ini?'
            : 'Berhenti di garasi! Tebak nama objek ini:',
      lanePreset: route.lanePreset,
      approachPos: stop.approachPos,
      adAnchorPos: stop.adAnchorPos,
      stopPos: stop.stopPos,
      exitPos: stop.exitPos,
      headingRotY: stop.headingRotY,
      cameraSide: stop.cameraSide,
    });
  }

  return {
    seedCode: spec.seedCode,
    title:
      theme === 'animals_birds'
        ? spec.lang === 'en'
          ? 'Stop & Guess the Bird & Animal!'
          : 'Berhenti di Garasi: Tebak Nama & Suara!'
        : theme === 'vehicles_heroes'
          ? spec.lang === 'en'
            ? 'Stop & Guess the Vehicle!'
            : 'Berhenti di Garasi: Tebak Kendaraan!'
          : spec.title,
    badge:
      theme === 'animals_birds'
        ? spec.lang === 'en'
          ? 'STOP & GUESS BIO'
          : 'TEBAK HEWAN'
        : theme === 'vehicles_heroes'
          ? spec.lang === 'en'
            ? 'STOP & GUESS RIDE'
            : 'TEBAK KENDARAAN'
          : spec.thumbnailBadge,
    lang: spec.lang,
    theme,
    mapId: spec.mapId,
    timeOfDay: spec.timeOfDay,
    weather: spec.weather,
    lanePreset: route.lanePreset,
    terrainSize,
    headingRotY: route.headingRotY,
    forwardDir: route.forwardDir,
    rounds,
    stageCenter: route.stageCenter,
  };
}

/**
 * Pure animation math for the new Drive-to-Garage Tebak Suara flow:
 * - `HOOK` / `SETUP`: drives smoothly past the sponsor reklame & decelerates to a STOP inside the garage.
 * - `ACTION` / `COUNTDOWN`: completely STOPPED (`speedNorm = 0`) while real sound plays & user guesses the name.
 * - `REVEAL`: garage marquee flips from `?` to name + emoji (`revealed = true`).
 * - `CELEBRATE`: rolls happily forward past the garage toward the exit lane!
 */
export function computeGuessSoundDrivePose(
  phase: AutoEduPhase,
  phaseProgress: number,
): {
  /** 0 = at approachPos, 1 = stopped at stopPos, >1 = rolling out toward exitPos */
  trackT: number;
  /** Normalized movement speed (0 when stopped at garage, >0 while driving in/out). */
  speedNorm: number;
  stoppedAtGarage: boolean;
  revealed: boolean;
  glowPulse: number;
} {
  const t = Math.max(0, Math.min(1, phaseProgress));
  if (phase === 'HOOK') {
    const ease = 0.25 * t;
    return {
      trackT: ease,
      speedNorm: 0.45,
      stoppedAtGarage: false,
      revealed: false,
      glowPulse: 0.45,
    };
  }
  if (phase === 'SETUP') {
    // Ease-out deceleration right into the garage bay
    const ease = 1 - Math.pow(1 - t, 3);
    const speedNorm = Math.max(0, (1 - t) * 1.15);
    return {
      trackT: ease,
      speedNorm,
      stoppedAtGarage: t > 0.94,
      revealed: false,
      glowPulse: 0.55 + t * 0.45,
    };
  }
  if (phase === 'ACTION') {
    return {
      trackT: 1,
      speedNorm: 0,
      stoppedAtGarage: true,
      revealed: false,
      glowPulse: 0.85 + Math.sin(t * Math.PI * 4) * 0.35,
    };
  }
  if (phase === 'COUNTDOWN') {
    return {
      trackT: 1,
      speedNorm: 0,
      stoppedAtGarage: true,
      revealed: false,
      glowPulse: 1.0 + Math.sin(t * Math.PI * 6) * 0.55,
    };
  }
  if (phase === 'REVEAL') {
    return {
      trackT: 1,
      speedNorm: 0,
      stoppedAtGarage: true,
      revealed: true,
      glowPulse: 1.9,
    };
  }
  if (phase === 'CELEBRATE') {
    // Smooth happy drive-out toward exitPos!
    const ease = t * t * (3 - 2 * t);
    return {
      trackT: 1 + ease * 0.88,
      speedNorm: Math.sin(t * Math.PI) * 0.95,
      stoppedAtGarage: false,
      revealed: true,
      glowPulse: 1.45,
    };
  }
  if (phase === 'CTA' || phase === 'DONE') {
    return {
      trackT: 1.88,
      speedNorm: 0,
      stoppedAtGarage: true,
      revealed: true,
      glowPulse: 1.2,
    };
  }
  return {
    trackT: 0,
    speedNorm: 0,
    stoppedAtGarage: false,
    revealed: false,
    glowPulse: 0.2,
  };
}

/**
 * Legacy helper kept for existing math tests — maps drive pose into gate door/roll-out metrics.
 */
export function computeGuessSoundGatePose(
  phase: AutoEduPhase,
  phaseProgress: number,
  isWinner: boolean,
): { doorOpen: number; rollOutZ: number; glowPulse: number } {
  const t = Math.max(0, Math.min(1, phaseProgress));
  if (phase === 'REVEAL') {
    const ease = 1 - Math.pow(1 - t, 3);
    return {
      doorOpen: isWinner ? ease : 0,
      rollOutZ: isWinner ? ease * 8.2 : 0,
      glowPulse: isWinner ? 1.8 : 0.15,
    };
  }
  if (phase === 'CELEBRATE' || phase === 'CTA' || phase === 'DONE') {
    return {
      doorOpen: isWinner ? 1 : 0,
      rollOutZ: isWinner ? 8.2 : 0,
      glowPulse: isWinner ? 1.4 : 0.1,
    };
  }
  if (phase === 'COUNTDOWN') {
    return {
      doorOpen: 0,
      rollOutZ: 0,
      glowPulse: 0.75 + Math.sin(t * Math.PI * 6) * 0.45,
    };
  }
  if (phase === 'ACTION') {
    return {
      doorOpen: 0,
      rollOutZ: 0,
      glowPulse: 0.55 + Math.sin(t * Math.PI * 4) * 0.3,
    };
  }
  return { doorOpen: 0, rollOutZ: 0, glowPulse: 0.2 };
}
