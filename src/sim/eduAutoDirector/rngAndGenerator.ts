import {
  ACTOR_POOL,
  ALL_AUTO_EDU_SINGLE_MODES,
  CAMERA_POOL,
  MODE_MAP_POOLS,
  TIME_POOL,
  WEATHER_POOL,
  type AutoEduMode,
  type AutoEduSingleMode,
  type EpisodeFingerprint,
  type EpisodeFormatPreset,
  type EpisodeLang,
  type GeneratedEpisodeSpec,
} from './typesAndPools.ts';

export function createSeededRng(seed: number): () => number {
  let s = (seed | 0) || 123456789;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function buildBalancedAnswerSlots(count: number, slotCount: number, rng: () => number): number[] {
  const safeSlots = Math.max(2, slotCount);
  const out: number[] = [];
  for (let i = 0; i < count; i++) {
    let pick = Math.floor(rng() * safeSlots);
    if (i > 0 && pick === out[i - 1]) {
      pick = (pick + 1 + Math.floor(rng() * (safeSlots - 1))) % safeSlots;
    }
    out.push(pick);
  }
  return out;
}

export function computeDiversityScore(a: EpisodeFingerprint, b: EpisodeFingerprint): number {
  let score = 0;
  if (a.mapId !== b.mapId) score += 1;
  if (a.actorId !== b.actorId) score += 1;
  if (a.weather !== b.weather) score += 1;
  if (a.timeOfDay !== b.timeOfDay) score += 1;
  if (a.cameraStyle !== b.cameraStyle) score += 1;
  if (a.answerSlots.join(',') !== b.answerSlots.join(',')) score += 1;
  return score;
}

function hashFingerprint(parts: string[]): string {
  const str = parts.join('|');
  let h1 = 0xdeadbeef ^ str.length;
  let h2 = 0x41c6ce57 ^ str.length;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0');
}

export function generateUniqueEpisodeSpec(opts: {
  mode: AutoEduMode;
  format: EpisodeFormatPreset;
  lang: EpisodeLang;
  baseSeed?: number;
  history?: readonly EpisodeFingerprint[];
  availableMusicTrackIds?: string[];
  nowMs?: number;
}): GeneratedEpisodeSpec {
  const nowMs = opts.nowMs ?? Date.now();
  const history = opts.history ?? [];
  const usedHashes = new Set(history.map((h) => h.hash));
  const last = history.length > 0 ? history[history.length - 1] : null;
  const roundCount = opts.format === 'short_9_16' ? 5 : 10;
  const baseSeed = opts.baseSeed ?? (nowMs & 0x7fffffff);

  for (let attempt = 0; attempt < 64; attempt++) {
    const seed = (baseSeed + attempt * 9973 + history.length * 313) >>> 0;
    const rng = createSeededRng(seed);
    const activeModes: AutoEduSingleMode[] =
      opts.mode === 'marathon'
        ? shuffleWithRng(ALL_AUTO_EDU_SINGLE_MODES, rng)
        : [opts.mode];
    const mapPool = opts.mode === 'marathon' ? MODE_MAP_POOLS.guess_sound : MODE_MAP_POOLS[opts.mode];
    const maps = last ? mapPool.filter((m) => m !== last.mapId) : mapPool;
    const actors = last ? ACTOR_POOL.filter((a) => a !== last.actorId) : ACTOR_POOL;
    const weathers = last ? WEATHER_POOL.filter((w) => w !== last.weather) : WEATHER_POOL;
    const times = last ? TIME_POOL.filter((t) => t !== last.timeOfDay) : TIME_POOL;
    const cameras = last ? CAMERA_POOL.filter((c) => c !== last.cameraStyle) : CAMERA_POOL;

    const mapId = maps[Math.floor(rng() * maps.length)] ?? mapPool[0];
    const actorId = actors[Math.floor(rng() * actors.length)] ?? ACTOR_POOL[0];
    const weather = weathers[Math.floor(rng() * weathers.length)] ?? WEATHER_POOL[0];
    const timeOfDay = times[Math.floor(rng() * times.length)] ?? TIME_POOL[0];
    const cameraStyle = cameras[Math.floor(rng() * cameras.length)] ?? CAMERA_POOL[0];
    const answerSlots = buildBalancedAnswerSlots(roundCount, 3, rng);

    const hash = hashFingerprint([opts.mode, opts.format, opts.lang, mapId, actorId, weather, timeOfDay, cameraStyle, answerSlots.join(','), String(seed)]);
    const fingerprint: EpisodeFingerprint = {
      hash, mode: opts.mode, format: opts.format, lang: opts.lang, mapId, actorId,
      weather, timeOfDay, cameraStyle, answerSlots, seed, createdAtMs: nowMs,
    };

    if (usedHashes.has(hash)) continue;
    if (last && computeDiversityScore(fingerprint, last) < 4) continue;

    const seedCode = `EDU-${seed.toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`;
    const title = opts.lang === 'id'
      ? `Episode ${opts.mode.replace(/_/g, ' ').toUpperCase()} — ${mapId.replace(/_/g, ' ')} (${seedCode})`
      : `${opts.mode.replace(/_/g, ' ').toUpperCase()} Episode — ${mapId.replace(/_/g, ' ')} (${seedCode})`;

    return {
      seed, seedCode, title, mode: opts.mode, activeModes, format: opts.format,
      lang: opts.lang, mapId, actorId, weather, timeOfDay, cameraStyle,
      answerSlots, roundCount, fingerprint,
    };
  }

  // Fallback with guaranteed unique salt
  const fallbackSeed = (baseSeed + nowMs + 77777) >>> 0;
  const rng = createSeededRng(fallbackSeed);
  const mapId = MODE_MAP_POOLS.guess_sound[0];
  const answerSlots = buildBalancedAnswerSlots(roundCount, 3, rng);
  const hash = hashFingerprint([opts.mode, String(fallbackSeed), String(Math.random())]);
  const fp: EpisodeFingerprint = {
    hash, mode: opts.mode, format: opts.format, lang: opts.lang, mapId,
    actorId: ACTOR_POOL[0], weather: 'sunny', timeOfDay: 'siang', cameraStyle: 'orbit',
    answerSlots, seed: fallbackSeed, createdAtMs: nowMs,
  };
  return {
    seed: fallbackSeed,
    seedCode: `EDU-${fallbackSeed.toString(36).toUpperCase().slice(0, 6).padStart(6, '0')}`,
    title: `EDU Episode ${fallbackSeed}`,
    mode: opts.mode,
    activeModes: opts.mode === 'marathon' ? [...ALL_AUTO_EDU_SINGLE_MODES] : [opts.mode],
    format: opts.format, lang: opts.lang, mapId, actorId: fp.actorId,
    weather: fp.weather, timeOfDay: fp.timeOfDay, cameraStyle: fp.cameraStyle,
    answerSlots, roundCount, fingerprint: fp,
  };
}

export function generateBatchEpisodeQueue(
  count: number,
  opts: {
    mode: AutoEduMode;
    format: EpisodeFormatPreset;
    lang: EpisodeLang;
    baseSeed?: number;
    history?: readonly EpisodeFingerprint[];
    nowMs?: number;
  },
): GeneratedEpisodeSpec[] {
  const runningHistory = [...(opts.history ?? [])];
  const out: GeneratedEpisodeSpec[] = [];
  for (let i = 0; i < count; i++) {
    const ep = generateUniqueEpisodeSpec({
      mode: opts.mode,
      format: opts.format,
      lang: opts.lang,
      baseSeed: (opts.baseSeed ?? 1000) + i * 7919,
      history: runningHistory,
      nowMs: (opts.nowMs ?? Date.now()) + i * 1000,
    });
    out.push(ep);
    runningHistory.push(ep.fingerprint);
  }
  return out;
}
