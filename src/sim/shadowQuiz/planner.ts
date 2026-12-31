import type { CustomQuizItemMeta } from '../customQuiz/index.ts';
import { filterCandidatesByTheme, SHADOW_QUIZ_POOL } from './catalog.ts';
import type {
  ShadowQuizCandidate,
  ShadowQuizCtaAction,
  ShadowQuizEpisodePlan,
  ShadowQuizLang,
  ShadowQuizOption,
  ShadowQuizRound,
  ShadowQuizTheme,
  ShadowQuizVec2,
} from './types.ts';

const CTA_ORDER: readonly ShadowQuizCtaAction[] = ['LIKE', 'COMMENT', 'SHARE'];
const HOST_VEHICLES = ['suv_offroad', 'sport_car', 'pickup_raptor', 'suv_g63', 'supercar_svj', 'city_bus'];
const HOST_COLORS = ['#f59e0b', '#38bdf8', '#22c55e', '#f43f5e', '#a855f7', '#06b6d4', '#fb923c'];
const ZONE_BANDS: ReadonlyArray<readonly [number, number]> = [
  [0.34, 0.56],
  [0.62, 0.88],
  [0.44, 0.72],
  [0.66, 0.92],
];

function createRng(seed: number): () => number {
  let state = (seed >>> 0) || 0x9e3779b9;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function customMetaToCandidate(item: CustomQuizItemMeta): ShadowQuizCandidate {
  return {
    assetId: item.id,
    category: 'custom',
    labelId: item.label,
    labelEn: item.label,
    hintId: item.hint || 'Tebak siapa/apa ini?',
    hintEn: item.hint || 'Guess who/what this is!',
    soundCue: item.soundCue || 'CUSTOM!',
    soundKind: 'custom',
    accentColor: item.accentColor || '#38bdf8',
    customItemId: item.id,
    hasCustomImage: item.hasImage,
    hasCustomAudio: item.hasAudio,
  };
}

export interface BuildPlanOptions {
  theme?: ShadowQuizTheme;
  lang?: ShadowQuizLang;
  roundCount?: number;
  loop?: boolean;
  seed?: number;
  seq?: number;
  mapId?: string;
  mapSize?: number;
  hostActorId?: string;
  hostColor?: string;
  recentWinnerIds?: readonly string[];
  customItems?: readonly CustomQuizItemMeta[];
  obstacles?: ReadonlyArray<{ x: number; z: number; radius: number }>;
}

function isClearOfObstacles(
  x: number,
  z: number,
  obstacles: ReadonlyArray<{ x: number; z: number; radius: number }>,
): boolean {
  for (let i = 0; i < obstacles.length; i += 1) {
    const ob = obstacles[i];
    if (Math.hypot(x - ob.x, z - ob.z) < ob.radius) return false;
  }
  return true;
}

export function buildShadowQuizEpisodePlan(opts: BuildPlanOptions = {}): ShadowQuizEpisodePlan {
  const theme: ShadowQuizTheme = opts.theme ?? 'mixed';
  const lang: ShadowQuizLang = opts.lang ?? 'id';
  const roundCount = Math.max(1, Math.min(8, Math.round(opts.roundCount ?? 3)));
  const seed = (opts.seed ?? Math.floor(Date.now() % 1_000_000_007)) >>> 0;
  const seq = opts.seq ?? Date.now();
  const rng = createRng(seed);

  const customCandidates = (opts.customItems ?? []).map(customMetaToCandidate);
  const builtInPool = theme === 'custom'
    ? [...SHADOW_QUIZ_POOL]
    : filterCandidatesByTheme(theme);

  let winnerPool: ShadowQuizCandidate[];
  let distractorPool: ShadowQuizCandidate[];
  if (theme === 'custom' && customCandidates.length > 0) {
    winnerPool = customCandidates;
    distractorPool = customCandidates.length >= 3
      ? customCandidates
      : [...customCandidates, ...builtInPool];
  } else if (theme === 'mixed' && customCandidates.length > 0) {
    winnerPool = [...customCandidates, ...builtInPool];
    distractorPool = winnerPool;
  } else {
    winnerPool = builtInPool.length >= 3 ? builtInPool : [...SHADOW_QUIZ_POOL];
    distractorPool = winnerPool;
  }

  const recentSet = new Set(opts.recentWinnerIds ?? []);
  const fresh = shuffleWithRng(winnerPool.filter((c) => !recentSet.has(c.assetId)), rng);
  const fallback = shuffleWithRng(winnerPool.filter((c) => recentSet.has(c.assetId)), rng);
  const winnerQueue = [...fresh, ...fallback];

  const mapSize = Math.max(200, opts.mapSize ?? 320);
  const safeHalf = Math.max(70, mapSize * 0.41);
  const startAngle = rng() * Math.PI * 2;
  const hostStandOff = 13.5;
  const obstacles = opts.obstacles ?? [];
  const rawStops: ShadowQuizVec2[] = [];

  for (let i = 0; i < roundCount; i += 1) {
    const sector = (i / roundCount) * Math.PI * 2;
    const band = ZONE_BANDS[i % ZONE_BANDS.length];
    let pt: ShadowQuizVec2 | null = null;
    for (let attempt = 0; attempt < 48; attempt += 1) {
      const ang = startAngle + sector + (rng() - 0.5) * (attempt < 24 ? 0.55 : 1.15);
      const r = Math.min(safeHalf * 0.92, safeHalf * (band[0] + rng() * (band[1] - band[0])));
      const cx = Number((Math.cos(ang) * r).toFixed(2));
      const cz = Number((Math.sin(ang) * r).toFixed(2));
      const spacedOk = rawStops.every((s) => Math.hypot(cx - s.x, cz - s.z) >= Math.max(52, safeHalf * 0.48));
      if (spacedOk && (obstacles.length === 0 || isClearOfObstacles(cx, cz, obstacles))) {
        pt = { x: cx, z: cz };
        break;
      }
    }
    if (!pt) {
      let bestPt: ShadowQuizVec2 | null = null;
      let bestClear = -1;
      for (let attempt = 0; attempt < 24; attempt += 1) {
        const ang = startAngle + sector + (attempt / 24) * Math.PI * 2;
        const r = safeHalf * (attempt % 2 === 0 ? 0.56 : 0.78);
        const cx = Number((Math.cos(ang) * r).toFixed(2));
        const cz = Number((Math.sin(ang) * r).toFixed(2));
        const minOb = obstacles.length
          ? Math.min(...obstacles.map((ob) => Math.hypot(cx - ob.x, cz - ob.z) - ob.radius))
          : 999;
        if (minOb > bestClear) {
          bestClear = minOb;
          bestPt = { x: cx, z: cz };
        }
      }
      pt = bestPt ?? {
        x: Number((Math.cos(startAngle + sector) * safeHalf * 0.62).toFixed(2)),
        z: Number((Math.sin(startAngle + sector) * safeHalf * 0.62).toFixed(2)),
      };
    }
    rawStops.push(pt);
  }

  const usedInEpisode = new Set<string>();
  const rounds: ShadowQuizRound[] = [];
  let prevExitPos: ShadowQuizVec2 | null = null;

  for (let index = 0; index < roundCount; index += 1) {
    const winner =
      winnerQueue.find((c) => !usedInEpisode.has(c.assetId)) ?? winnerQueue[index % winnerQueue.length];
    usedInEpisode.add(winner.assetId);

    const others = shuffleWithRng(distractorPool.filter((c) => c.assetId !== winner.assetId), rng);
    const sameCat = others.filter((c) => c.category === winner.category);
    const diffCat = others.filter((c) => c.category !== winner.category);
    const chosenDistractors = [...sameCat, ...diffCat].slice(0, 2);
    const rawThree = shuffleWithRng([winner, ...chosenDistractors], rng);
    const options: ShadowQuizOption[] = rawThree.map((candidate, optIdx) => ({
      candidate,
      cta: CTA_ORDER[optIdx] ?? 'SHARE',
      isWinner: candidate.assetId === winner.assetId,
    }));
    const correctOptionIndex = Math.max(0, options.findIndex((o) => o.isWinner));

    const stopPos = rawStops[index];
    const prevStop = rawStops[(index - 1 + roundCount) % roundCount];
    const nextStop = rawStops[(index + 1) % roundCount];
    let dirX = stopPos.x - prevStop.x;
    let dirZ = stopPos.z - prevStop.z;
    if (Math.hypot(dirX, dirZ) < 1) {
      dirX = nextStop.x - stopPos.x;
      dirZ = nextStop.z - stopPos.z;
    }
    if (Math.hypot(dirX, dirZ) < 1) { dirX = 0; dirZ = -1; }
    const dirLen = Math.hypot(dirX, dirZ);
    const headingRotY = Math.atan2(-(dirX / dirLen), -(dirZ / dirLen));
    const fx = -Math.sin(headingRotY);
    const fz = -Math.cos(headingRotY);
    const rx = -fz;
    const rz = fx;
    const cameraSide: 1 | -1 = index % 2 === 0 ? 1 : -1;

    const approachPos = {
      x: Number((stopPos.x - fx * (hostStandOff + 20)).toFixed(2)),
      z: Number((stopPos.z - fz * (hostStandOff + 20)).toFixed(2)),
    };
    const exitPos = {
      x: Number((stopPos.x + fx * 28 + rx * 12 * cameraSide).toFixed(2)),
      z: Number((stopPos.z + fz * 28 + rz * 12 * cameraSide).toFixed(2)),
    };
    const driveFromPos: ShadowQuizVec2 = prevExitPos
      ? { x: prevExitPos.x, z: prevExitPos.z }
      : {
          x: Number((prevStop.x * 0.55 - fx * 18).toFixed(2)),
          z: Number((prevStop.z * 0.55 - fz * 18).toFixed(2)),
        };
    const hostStopX = stopPos.x - fx * hostStandOff;
    const hostStopZ = stopPos.z - fz * hostStandOff;
    const curveCtrlPos: ShadowQuizVec2 = {
      x: Number(((driveFromPos.x + hostStopX) * 0.5 + rx * 14 * cameraSide).toFixed(2)),
      z: Number(((driveFromPos.z + hostStopZ) * 0.5 + rz * 14 * cameraSide).toFixed(2)),
    };
    prevExitPos = exitPos;

    rounds.push({
      index,
      winner,
      options,
      correctOptionIndex,
      driveFromPos,
      curveCtrlPos,
      approachPos,
      stopPos,
      exitPos,
      adAnchorPos: {
        x: Number((stopPos.x + fx * 3.5).toFixed(2)),
        z: Number((stopPos.z + fz * 3.5).toFixed(2)),
      },
      headingRotY,
      cameraSide,
    });
  }

  const seedCode = `SQ-${seed.toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`;
  return {
    seq,
    seed,
    seedCode,
    theme,
    lang,
    loop: opts.loop ?? false,
    mapId: opts.mapId || 'padang',
    mapSize,
    hostActorId: opts.hostActorId || HOST_VEHICLES[Math.floor(rng() * HOST_VEHICLES.length)],
    hostColor: opts.hostColor || HOST_COLORS[Math.floor(rng() * HOST_COLORS.length)],
    rounds,
  };
}
