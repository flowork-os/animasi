import type { CustomQuizItemMeta } from '../customQuiz/index.ts';
import type { EpisodeFormatPreset, EpisodeLang } from '../eduAutoDirector.ts';
import { buildBalancedAnswerSlots, createSeededRng, shuffleWithRng } from '../eduAutoDirector.ts';
import type { AutoEduPhase } from '../eduPhaseMachine.ts';

export type SoundQuizTheme = 'animals_birds' | 'vehicles_heroes' | 'mixed' | 'custom';
export type SoundQuizFamily = 'animal' | 'wild_animal' | 'bird' | 'character' | 'air_sea' | 'vehicle';

export interface SoundQuizActorMeta {
  id: string;
  assetId: string;
  labelId: string;
  labelEn: string;
  kind: 'animal' | 'vehicle';
  family: SoundQuizFamily;
  color: string;
  emoji: string;
  soundHint: string;
  soundHintId: string;
  soundHintEn: string;
  sfxUrl?: string;
  customItemId?: string;
  hasCustomImage?: boolean;
  hasCustomAudio?: boolean;
}

export interface GuessSoundGarageColor {
  key: string;
  hex: string;
  labelId: string;
  labelEn: string;
}

export interface GuessSoundGateItem {
  slotIndex: number;
  label: string;
  emoji: string;
  hex: string;
  color: GuessSoundGarageColor;
  isWinner: boolean;
  actorId: string;
  actor: SoundQuizActorMeta;
}

export interface GuessSoundHudGateItem {
  slotIndex: number;
  hex: string;
  label: string;
  emoji: string;
  isWinner: boolean;
}

export interface GuessSoundVec2 {
  x: number;
  z: number;
}

export interface GuessSoundRound {
  index: number;
  roundIndex: number;
  correctSlot: number;
  winnerSlot: number;
  correctActor: SoundQuizActorMeta;
  winner: SoundQuizActorMeta;
  garageColor: GuessSoundGarageColor;
  options: [SoundQuizActorMeta, SoundQuizActorMeta, SoundQuizActorMeta];
  approachPos: GuessSoundVec2;
  driveFromPos: GuessSoundVec2;
  curveCtrlPos: GuessSoundVec2;
  stopPos: GuessSoundVec2;
  exitPos: GuessSoundVec2;
  adAnchorPos: GuessSoundVec2;
  headingRotY: number;
  cameraSide: 1 | -1;
  startZ: number;
  gateZ: number;
  gates: GuessSoundGateItem[];
}

export interface GuessSoundEpisodePlan {
  seed: number;
  seedCode: string;
  title: string;
  badge: string;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  theme: SoundQuizTheme;
  mapId: string;
  lanePreset: string;
  hostActorId: string;
  hostColor: string;
  cameraStyle: string;
  rounds: GuessSoundRound[];
  roundCount: number;
  totalDurationSec: number;
}

export type GuessSoundPhase = AutoEduPhase;

export interface GuessSoundHudSnapshot {
  active: boolean;
  phase: GuessSoundPhase;
  lang: EpisodeLang;
  badge: string;
  title: string;
  mapId: string;
  lanePreset: string;
  seedCode: string;
  roundIndex: number;
  roundCount: number;
  countdownValue: 0 | 1 | 2 | 3 | number;
  stoppedAtGarage: boolean;
  winnerSlot: number;
  winnerEmoji: string;
  winnerLabel: string;
  winnerSoundHint: string;
  gates: GuessSoundHudGateItem[];
  progress: number;
}

export interface GuessSoundDrivePose {
  trackT: number;
  speedNorm: number;
  stoppedAtGarage: boolean;
  revealed: boolean;
  glowPulse: number;
}

const GARAGE_COLORS: GuessSoundGarageColor[] = [
  { key: 'amber', hex: '#f59e0b', labelId: 'Kuning', labelEn: 'Yellow' },
  { key: 'sky', hex: '#38bdf8', labelId: 'Biru', labelEn: 'Blue' },
  { key: 'emerald', hex: '#22c55e', labelId: 'Hijau', labelEn: 'Green' },
  { key: 'rose', hex: '#f43f5e', labelId: 'Merah', labelEn: 'Red' },
  { key: 'violet', hex: '#a855f7', labelId: 'Ungu', labelEn: 'Purple' },
];

const HOST_COLORS = ['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e', '#a855f7', '#06b6d4', '#fb923c', '#eab308'];
const HOST_VEHICLE_FALLBACKS = ['suv_offroad', 'sport_car', 'pickup_raptor', 'suv_g63', 'supercar_svj', 'city_bus'];

const ANIMAL_ACTORS: SoundQuizActorMeta[] = [
  { id: 'cow', assetId: 'cow', labelId: 'Sapi', labelEn: 'Cow', kind: 'animal', family: 'animal', color: '#f8fafc', emoji: '🐄', soundHint: 'MOO!', soundHintId: 'MOO! MOO!', soundHintEn: 'MOO! MOO!' },
  { id: 'dog', assetId: 'dog', labelId: 'Anjing', labelEn: 'Dog', kind: 'animal', family: 'animal', color: '#d97706', emoji: '🐶', soundHint: 'WOOF!', soundHintId: 'GUK! GUK!', soundHintEn: 'WOOF! WOOF!' },
  { id: 'cat', assetId: 'cat', labelId: 'Kucing', labelEn: 'Cat', kind: 'animal', family: 'animal', color: '#fb923c', emoji: '🐱', soundHint: 'MEOW!', soundHintId: 'MEONG!', soundHintEn: 'MEOW!' },
  { id: 'duck', assetId: 'duck', labelId: 'Bebek', labelEn: 'Duck', kind: 'animal', family: 'bird', color: '#facc15', emoji: '🦆', soundHint: 'QUACK!', soundHintId: 'KWEK! KWEK!', soundHintEn: 'QUACK! QUACK!' },
  { id: 'lion', assetId: 'lion', labelId: 'Singa', labelEn: 'Lion', kind: 'animal', family: 'wild_animal', color: '#f59e0b', emoji: '🦁', soundHint: 'ROAR!', soundHintId: 'RAWRR!', soundHintEn: 'ROAR!' },
  { id: 'sheep', assetId: 'sheep', labelId: 'Domba', labelEn: 'Sheep', kind: 'animal', family: 'animal', color: '#e2e8f0', emoji: '🐑', soundHint: 'BAA!', soundHintId: 'MBEEK!', soundHintEn: 'BAA!' },
  { id: 'horse', assetId: 'horse', labelId: 'Kuda', labelEn: 'Horse', kind: 'animal', family: 'animal', color: '#92400e', emoji: '🐴', soundHint: 'NEIGH!', soundHintId: 'HIHAAA!', soundHintEn: 'NEIGH!' },
  { id: 'elephant', assetId: 'elephant', labelId: 'Gajah', labelEn: 'Elephant', kind: 'animal', family: 'wild_animal', color: '#94a3b8', emoji: '🐘', soundHint: 'TRUMPET!', soundHintId: 'TUUT!', soundHintEn: 'TRUMPET!' },
  { id: 'frog', assetId: 'frog', labelId: 'Katak', labelEn: 'Frog', kind: 'animal', family: 'animal', color: '#22c55e', emoji: '🐸', soundHint: 'RIBBIT!', soundHintId: 'KROK! KROK!', soundHintEn: 'RIBBIT!' },
  { id: 'rooster', assetId: 'rooster', labelId: 'Ayam Jago', labelEn: 'Rooster', kind: 'animal', family: 'bird', color: '#ef4444', emoji: '🐓', soundHint: 'COCK-A-DOODLE-DOO!', soundHintId: 'KUKURUYUK!', soundHintEn: 'COCK-A-DOODLE-DOO!' },
];

const VEHICLE_ACTORS: SoundQuizActorMeta[] = [
  { id: 'police_car', assetId: 'police_car', labelId: 'Mobil Polisi', labelEn: 'Police Car', kind: 'vehicle', family: 'vehicle', color: '#3b82f6', emoji: '🚓', soundHint: 'WEE-WOO!', soundHintId: 'NIU-NIU!', soundHintEn: 'WEE-WOO!' },
  { id: 'fire_truck', assetId: 'fire_truck', labelId: 'Truk Pemadam', labelEn: 'Fire Truck', kind: 'vehicle', family: 'vehicle', color: '#ef4444', emoji: '🚒', soundHint: 'SIREN!', soundHintId: 'WUUU-WUUU!', soundHintEn: 'SIREN!' },
  { id: 'ambulance', assetId: 'ambulance', labelId: 'Ambulans', labelEn: 'Ambulance', kind: 'vehicle', family: 'vehicle', color: '#f8fafc', emoji: '🚑', soundHint: 'NEE-NAW!', soundHintId: 'NII-NUU!', soundHintEn: 'NEE-NAW!' },
  { id: 'helicopter', assetId: 'helicopter', labelId: 'Helikopter', labelEn: 'Helicopter', kind: 'vehicle', family: 'air_sea', color: '#0ea5e9', emoji: '🚁', soundHint: 'WHOP-WHOP!', soundHintId: 'TAK-TAK-TAK!', soundHintEn: 'WHOP-WHOP!' },
  { id: 'sport_car', assetId: 'sport_car', labelId: 'Mobil Sport', labelEn: 'Sport Car', kind: 'vehicle', family: 'vehicle', color: '#f43f5e', emoji: '🏎️', soundHint: 'VROOM!', soundHintId: 'NGEEENG!', soundHintEn: 'VROOM!' },
  { id: 'dump_truck', assetId: 'dump_truck', labelId: 'Truk Dump', labelEn: 'Dump Truck', kind: 'vehicle', family: 'vehicle', color: '#f59e0b', emoji: '🚚', soundHint: 'HONK-HONK!', soundHintId: 'TIIIN! TIIIN!', soundHintEn: 'HONK-HONK!' },
  { id: 'farm_tractor', assetId: 'farm_tractor', labelId: 'Traktor', labelEn: 'Tractor', kind: 'vehicle', family: 'vehicle', color: '#16a34a', emoji: '🚜', soundHint: 'CHUG-CHUG!', soundHintId: 'BRUM-BRUM!', soundHintEn: 'CHUG-CHUG!' },
  { id: 'city_bus', assetId: 'city_bus', labelId: 'Bus Kota', labelEn: 'City Bus', kind: 'vehicle', family: 'vehicle', color: '#eab308', emoji: '🚌', soundHint: 'BEEP-BEEP!', soundHintId: 'TELOLET!', soundHintEn: 'BEEP-BEEP!' },
];

export function getSoundQuizLabel(meta: SoundQuizActorMeta, lang: EpisodeLang): string {
  return lang === 'id' ? meta.labelId : meta.labelEn;
}

export function getGuessSoundLaneLabel(lanePreset: string | number, lang: EpisodeLang = 'en'): string {
  if (typeof lanePreset === 'number') {
    return lanePreset === 0 ? 'LIKE' : lanePreset === 1 ? 'SHARE' : 'COMMENT';
  }
  if (lang === 'id') return lanePreset === 'straight' ? 'Jalur Lurus' : 'Jalur Garasi';
  return lanePreset === 'straight' ? 'Straight Lane' : 'Garage Lane';
}

export function buildGuessSoundEpisodePlan(opts: {
  seed?: number;
  lang: EpisodeLang;
  format: EpisodeFormatPreset;
  theme: SoundQuizTheme;
  roundCount?: number;
  mapSize?: number;
  mapId?: string;
  hostActorId?: string;
  hostColor?: string;
  cameraStyle?: string;
  answerSlots?: readonly number[];
  customItems?: readonly CustomQuizItemMeta[];
}): GuessSoundEpisodePlan {
  const seed = (opts.seed ?? Date.now()) >>> 0;
  const rng = createSeededRng(seed);
  const customActors: SoundQuizActorMeta[] = (opts.customItems ?? []).map((item) => ({
    id: item.id,
    assetId: item.id,
    labelId: item.label,
    labelEn: item.label,
    kind: 'vehicle',
    family: 'character',
    color: item.accentColor || '#38bdf8',
    emoji: '⭐',
    soundHint: item.soundCue || 'CUSTOM!',
    soundHintId: item.hint || item.soundCue || 'Tebak siapa/apa ini?',
    soundHintEn: item.hint || item.soundCue || 'Guess who/what this is!',
    customItemId: item.id,
    hasCustomImage: item.hasImage,
    hasCustomAudio: item.hasAudio,
  }));
  const builtInPool =
    opts.theme === 'animals_birds'
      ? ANIMAL_ACTORS
      : opts.theme === 'vehicles_heroes'
        ? VEHICLE_ACTORS
        : [...ANIMAL_ACTORS, ...VEHICLE_ACTORS];
  const winnerPool =
    opts.theme === 'custom' && customActors.length > 0
      ? customActors
      : opts.theme === 'mixed' && customActors.length > 0
        ? [...customActors, ...builtInPool]
        : builtInPool;
  const pool =
    winnerPool.length >= 3 ? winnerPool : [...winnerPool, ...builtInPool];
  const roundCount = opts.roundCount ?? (opts.format === 'short_9_16' ? 4 : 8);
  const baseSlots = buildBalancedAnswerSlots(roundCount, 3, rng);
  const slots = Array.from({ length: roundCount }, (_, idx) => {
    const provided = opts.answerSlots?.[idx];
    return typeof provided === 'number' && provided >= 0 && provided < 3 ? provided : baseSlots[idx];
  });
  const shuffled = shuffleWithRng(winnerPool, rng);
  const palette = shuffleWithRng(GARAGE_COLORS, rng);
  const rounds: GuessSoundRound[] = [];

  const mapSize = Math.max(200, opts.mapSize ?? 320);
  const safeHalf = Math.max(70, mapSize * 0.41);
  const startAngle = rng() * Math.PI * 2;
  const hostStandOff = 12.5;
  const approachBack = 20.0;
  const exitAhead = 28.0;
  // Scatter garages organically across inner/mid/outer map bands so driving tours the entire map past billboards
  const zoneBands: Array<[number, number]> = [
    [0.34, 0.56],
    [0.62, 0.88],
    [0.44, 0.72],
    [0.66, 0.92],
  ];
  const rawStops: GuessSoundVec2[] = [];
  for (let i = 0; i < roundCount; i++) {
    const sector = (i / roundCount) * Math.PI * 2;
    const band = zoneBands[i % zoneBands.length];
    let pt: GuessSoundVec2 | null = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const ang = startAngle + sector + (rng() - 0.5) * 0.48;
      const rFrac = band[0] + rng() * (band[1] - band[0]);
      const r = Math.min(safeHalf * 0.92, safeHalf * rFrac);
      const cx = Number((Math.cos(ang) * r).toFixed(2));
      const cz = Number((Math.sin(ang) * r).toFixed(2));
      if (rawStops.every((s) => Math.hypot(cx - s.x, cz - s.z) >= Math.max(52, safeHalf * 0.48))) {
        pt = { x: cx, z: cz };
        break;
      }
    }
    if (!pt) {
      const fallbackR = safeHalf * (i % 2 === 0 ? 0.52 : 0.82);
      pt = {
        x: Number((Math.cos(startAngle + sector) * fallbackR).toFixed(2)),
        z: Number((Math.sin(startAngle + sector) * fallbackR).toFixed(2)),
      };
    }
    rawStops.push(pt);
  }
  let prevExitPos: GuessSoundVec2 | null = null;

  for (let i = 0; i < roundCount; i++) {
    const correctActor = shuffled[i % shuffled.length];
    const distractors = shuffleWithRng(
      pool.filter((a) => a.id !== correctActor.id),
      rng,
    ).slice(0, 2);
    const correctSlot = slots[i];
    const optionsArr: SoundQuizActorMeta[] = [];
    let dIdx = 0;
    for (let s = 0; s < 3; s++) {
      if (s === correctSlot) optionsArr.push(correctActor);
      else optionsArr.push(distractors[dIdx++]);
    }
    const gates: GuessSoundGateItem[] = optionsArr.map((act, sIdx) => {
      const col = palette[(sIdx + i) % palette.length];
      return {
        slotIndex: sIdx,
        label: getSoundQuizLabel(act, opts.lang),
        emoji: act.emoji,
        hex: col.hex,
        color: col,
        isWinner: sIdx === correctSlot,
        actorId: act.id,
        actor: act,
      };
    });

    const stopX = rawStops[i].x;
    const stopZ = rawStops[i].z;
    const prevStop = rawStops[(i - 1 + roundCount) % roundCount];
    const nextStop = rawStops[(i + 1) % roundCount];
    let dirX = stopX - prevStop.x;
    let dirZ = stopZ - prevStop.z;
    if (Math.hypot(dirX, dirZ) < 1) {
      dirX = nextStop.x - stopX;
      dirZ = nextStop.z - stopZ;
    }
    if (Math.hypot(dirX, dirZ) < 1) { dirX = 0; dirZ = -1; }
    const dirLen = Math.hypot(dirX, dirZ);
    const headingRotY = Math.atan2(-(dirX / dirLen), -(dirZ / dirLen));
    const fx = -Math.sin(headingRotY);
    const fz = -Math.cos(headingRotY);
    const rx = -fz;
    const rz = fx;
    const approachPos = {
      x: Number((stopX - fx * (hostStandOff + approachBack)).toFixed(2)),
      z: Number((stopZ - fz * (hostStandOff + approachBack)).toFixed(2)),
    };
    const exitPos = {
      x: Number((stopX + fx * exitAhead + rx * 12).toFixed(2)),
      z: Number((stopZ + fz * exitAhead + rz * 12).toFixed(2)),
    };
    // Drive smoothly from the previous garage's exit across the map (or far across map on round 0)
    const driveFromPos: GuessSoundVec2 = prevExitPos
      ? { x: prevExitPos.x, z: prevExitPos.z }
      : {
          x: Number((prevStop.x * 0.55 - fx * 18).toFixed(2)),
          z: Number((prevStop.z * 0.55 - fz * 18).toFixed(2)),
        };
    const hostStopX = stopX - fx * hostStandOff;
    const hostStopZ = stopZ - fz * hostStandOff;
    const curveSide = i % 2 === 0 ? 1 : -1;
    const midX = (driveFromPos.x + hostStopX) * 0.5;
    const midZ = (driveFromPos.z + hostStopZ) * 0.5;
    const curveCtrlPos: GuessSoundVec2 = {
      x: Number((midX + (hostStopX - fx * 24 - midX) * 0.45 + rx * 14 * curveSide).toFixed(2)),
      z: Number((midZ + (hostStopZ - fz * 24 - midZ) * 0.45 + rz * 14 * curveSide).toFixed(2)),
    };
    prevExitPos = exitPos;

    const garageColor = palette[i % palette.length];
    rounds.push({
      index: i,
      roundIndex: i,
      correctSlot,
      winnerSlot: correctSlot,
      correctActor,
      winner: correctActor,
      garageColor,
      options: optionsArr as [SoundQuizActorMeta, SoundQuizActorMeta, SoundQuizActorMeta],
      approachPos,
      driveFromPos,
      curveCtrlPos,
      stopPos: { x: stopX, z: stopZ },
      exitPos,
      adAnchorPos: {
        x: Number((stopX - fx * 10 + rx * (i % 2 === 0 ? 11 : -11)).toFixed(2)),
        z: Number((stopZ - fz * 10 + rz * (i % 2 === 0 ? 11 : -11)).toFixed(2)),
      },
      headingRotY,
      cameraSide: i % 2 === 0 ? 1 : -1,
      startZ: approachPos.z,
      gateZ: stopZ,
      gates,
    });
  }

  const seedCode = `GS-${seed.toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`;
  const hostActorId =
    opts.hostActorId || HOST_VEHICLE_FALLBACKS[Math.floor(rng() * HOST_VEHICLE_FALLBACKS.length)];
  const hostColor = opts.hostColor || HOST_COLORS[Math.floor(rng() * HOST_COLORS.length)];
  return {
    seed,
    seedCode,
    title: opts.lang === 'id' ? `Tebak Suara! (${seedCode})` : `Guess the Sound! (${seedCode})`,
    badge: opts.lang === 'id' ? 'TEBAK SUARA' : 'GUESS SOUND',
    lang: opts.lang,
    format: opts.format,
    theme: opts.theme,
    mapId: opts.mapId || 'padang',
    lanePreset: 'garage',
    hostActorId,
    hostColor,
    cameraStyle: opts.cameraStyle || 'orbit',
    rounds,
    roundCount,
    totalDurationSec: roundCount * 11,
  };
}

function smooth01(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function computeGuessSoundDrivePose(
  phase: GuessSoundPhase,
  phaseProgress: number,
): GuessSoundDrivePose {
  const p = Math.max(0, Math.min(1, phaseProgress));
  if (phase === 'HOOK') {
    const e = smooth01(p);
    return {
      trackT: 0.22 * e,
      speedNorm: Math.min(0.65, Math.sin(p * Math.PI * 0.5) * 0.65),
      stoppedAtGarage: false,
      revealed: false,
      glowPulse: 0.5,
    };
  }
  if (phase === 'SETUP') {
    const e = smooth01(p);
    // Smooth cruise into gentle brake right up to the stop pad
    const speedCurve = Math.sin(Math.min(1, p * 1.05) * Math.PI);
    const speedNorm = p > 0.96 ? 0 : Math.max(0.06, 0.2 + speedCurve * 0.72);
    return {
      trackT: 0.22 + 0.78 * e,
      speedNorm,
      stoppedAtGarage: p > 0.96,
      revealed: false,
      glowPulse: 0.65,
    };
  }
  if (phase === 'ACTION' || phase === 'COUNTDOWN') {
    return {
      trackT: 1,
      speedNorm: 0,
      stoppedAtGarage: true,
      revealed: false,
      glowPulse: 0.7 + Math.sin(p * Math.PI * 4) * 0.35,
    };
  }
  if (phase === 'REVEAL') {
    return { trackT: 1, speedNorm: 0, stoppedAtGarage: true, revealed: true, glowPulse: 1.3 };
  }
  if (phase === 'CELEBRATE' || phase === 'CTA' || phase === 'DONE') {
    const e = smooth01(p);
    const speedNorm = Math.sin(p * Math.PI) * 0.72;
    return {
      trackT: 1 + e,
      speedNorm: Math.max(0.08, speedNorm),
      stoppedAtGarage: false,
      revealed: true,
      glowPulse: 1.0,
    };
  }
  return { trackT: 0, speedNorm: 0, stoppedAtGarage: false, revealed: false, glowPulse: 0.4 };
}
