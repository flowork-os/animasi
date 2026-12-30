import type { MapPresetId, TimeOfDay, WeatherMode } from './types.ts';
import {
  TRACKED_STEP_SOUND_IDS,
  TRACKED_VEHICLE_SOUND_IDS,
} from './movementSounds.ts';

export type AutoEduSingleModeId =
  | 'guess_sound'
  | 'traffic_light'
  | 'math_race'
  | 'compare_race'
  | 'habitat_sort';

export type AutoEduModeId = AutoEduSingleModeId | 'marathon';

export type EpisodeFormatPreset = 'short_9_16' | 'long_16_9';

export type EpisodeLang = 'id' | 'en';

export type AutoEduCameraShot =
  | 'intro_orbit'
  | 'clue_closeup'
  | 'side_chase'
  | 'top_reveal'
  | 'hero_celebration'
  | 'wide_establishing';

export interface EduColorSwatch {
  key: 'red' | 'blue' | 'green' | 'yellow' | 'pink' | 'purple' | 'orange' | 'cyan';
  hex: string;
  labelId: string;
  labelEn: string;
}

export const AUTO_EDU_COLORS: EduColorSwatch[] = [
  { key: 'red', hex: '#ef4444', labelId: 'Merah', labelEn: 'Red' },
  { key: 'blue', hex: '#3b82f6', labelId: 'Biru', labelEn: 'Blue' },
  { key: 'green', hex: '#22c55e', labelId: 'Hijau', labelEn: 'Green' },
  { key: 'yellow', hex: '#facc15', labelId: 'Kuning', labelEn: 'Yellow' },
  { key: 'pink', hex: '#f472b6', labelId: 'Merah Muda', labelEn: 'Pink' },
  { key: 'purple', hex: '#a855f7', labelId: 'Ungu', labelEn: 'Purple' },
  { key: 'orange', hex: '#f97316', labelId: 'Oranye', labelEn: 'Orange' },
  { key: 'cyan', hex: '#06b6d4', labelId: 'Biru Muda', labelEn: 'Cyan' },
];

export const ALL_TIMES_OF_DAY: TimeOfDay[] = ['siang', 'sore', 'senja', 'malam'];
export const ALL_WEATHERS: WeatherMode[] = ['cerah', 'mendung'];

export const ALL_AUTO_EDU_SINGLE_MODES: AutoEduSingleModeId[] = [
  'guess_sound',
  'traffic_light',
  'math_race',
  'compare_race',
  'habitat_sort',
];

export const AUTO_EDU_MUSIC_TRACK_IDS: string[] = [
  'folder:Circuit Cold.mp3',
  "folder:I'm Still a Human Hand.mp3",
  'folder:Reaching Through the Circuit.mp3',
  'folder:Still Asking Why.mp3',
];

export const AUTO_EDU_CAMERA_POOL: AutoEduCameraShot[] = [
  'intro_orbit',
  'clue_closeup',
  'side_chase',
  'top_reveal',
  'hero_celebration',
  'wide_establishing',
];

/** All 39 actors with tailored movement/footstep/engine sound signatures. */
export const ALL_SOUND_ACTOR_IDS: string[] = [
  ...TRACKED_VEHICLE_SOUND_IDS,
  ...TRACKED_STEP_SOUND_IDS,
];

/** Map affinity pools matching existing maps in `src/maps/*.ts`. */
export const MODE_MAP_POOLS: Record<AutoEduSingleModeId, MapPresetId[]> = {
  guess_sound: [
    'kota_mini',
    'ladang',
    'kebun_traktor',
    'pantai_pesawat',
    'sirkuit',
    'pelabuhan_kontainer',
    'taman_dino',
    'teluk_aurora',
    'parade_warna',
    'lembah_sakura',
    'padang',
    'darat',
    'pesisir',
    'salju',
    'gurun_ngarai',
    'kota_cyberpunk',
    'festival_lampion',
    'hutan_kunang',
  ],
  traffic_light: [
    'kota_mini',
    'sirkuit',
    'parade_warna',
    'lembah_sakura',
    'kota_cyberpunk',
    'padang',
    'darat',
    'pesisir',
  ],
  math_race: [
    'tanjakan_bola',
    'parade_warna',
    'ladang',
    'pelabuhan_kontainer',
    'lembah_sakura',
    'kota_mini',
    'pesisir',
    'padang',
  ],
  compare_race: [
    'mega_ramp',
    'tanjakan_bola',
    'sirkuit',
    'padang',
    'gurun_ngarai',
    'salju',
    'darat',
    'gunung',
  ],
  habitat_sort: [
    'kota_mini',
    'ladang',
    'kebun_traktor',
    'laut',
    'pelabuhan_kontainer',
    'udara',
    'pantai_pesawat',
    'salju',
    'hutan_kunang',
    'festival_lampion',
    'teluk_aurora',
  ],
};

export interface EpisodeFingerprint {
  hash: string;
  seed: number;
  mode: AutoEduModeId;
  activeModes: AutoEduSingleModeId[];
  mapId: MapPresetId;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  castKey: string; // sorted actor IDs joined by ","
  colorKey: string; // palette keys joined by ","
  structureKey: string; // shuffled answer slots / round pattern
  cameraKey: string; // shuffled camera sequence
  audioKey: string; // musicTrackId + lang + titleVariant
  titleKey: string; // title template index + hook index
  createdAt: number;
}

export interface EpisodeSpec {
  seed: number;
  seedCode: string;
  mode: AutoEduModeId;
  activeModes: AutoEduSingleModeId[];
  format: EpisodeFormatPreset;
  lang: EpisodeLang;
  roundCount: number;
  // Dimension 1: Map & Atmosphere
  mapId: MapPresetId;
  timeOfDay: TimeOfDay;
  weather: WeatherMode;
  // Dimension 2: Cast / Actors
  actorIds: string[];
  // Dimension 3: Color Palette
  colors: EduColorSwatch[];
  // Dimension 4: Structure & Shuffled Answer Slots
  answerSlots: number[]; // balanced 0..2 slot indices per round
  roundSeeds: number[];
  // Dimension 5: Camera Sequence
  cameraSequence: AutoEduCameraShot[];
  // Dimension 6: Music & Audio Hooks
  musicTrackId: string;
  praiseVariant: number;
  hookVariant: number;
  ctaVariant: number;
  // Dimension 7: Title & Thumbnail Metadata
  title: string;
  thumbnailBadge: string;
  titleTemplateIndex: number;
  // Anti-duplicate tracking
  diversityScore: number; // 0..7 compared to immediately previous episode
  fingerprint: EpisodeFingerprint;
}

export const EPISODE_HISTORY_STORAGE_KEY = 'flow_edu_episode_history_v1';
export const DEFAULT_HISTORY_LIMIT = 100;
export const DEFAULT_MIN_DIVERSITY_SCORE = 4;

/** Fast, deterministic 32-bit seeded PRNG (Mulberry32). */
export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Deterministic FNV-1a 32-bit hash returning an 8-char hex digest. */
export function hashString32(input: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

/** Format a numeric seed as a short reproducible code (e.g. `EDU-4F9A1C`). */
export function formatEpisodeSeedCode(seed: number): string {
  return `EDU-${(seed >>> 0).toString(16).toUpperCase().padStart(8, '0').slice(-6)}`;
}

/** Pure Fisher-Yates shuffle using the supplied PRNG. */
export function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = out[i];
    out[i] = out[j];
    out[j] = tmp;
  }
  return out;
}

/** Generate a balanced, non-repetitive sequence of answer slots (0..slotCount-1). */
export function buildBalancedAnswerSlots(
  roundCount: number,
  slotCount: number,
  rng: () => number,
): number[] {
  const safeSlots = Math.max(1, slotCount);
  const result: number[] = [];
  while (result.length < roundCount) {
    const batch = shuffleWithRng(
      Array.from({ length: safeSlots }, (_, i) => i),
      rng,
    );
    if (result.length > 0 && batch.length > 1 && batch[0] === result[result.length - 1]) {
      const swap = batch[0];
      batch[0] = batch[1];
      batch[1] = swap;
    }
    for (const s of batch) {
      if (result.length < roundCount) result.push(s);
    }
  }
  return result;
}

/** Count how many of the 7 dimensions differ between two EpisodeFingerprints (0..7). */
export function computeDiversityScore(
  candidate: EpisodeFingerprint,
  previous: EpisodeFingerprint | null | undefined,
): number {
  if (!previous) return 7;
  let score = 0;
  if (candidate.mapId !== previous.mapId || candidate.timeOfDay !== previous.timeOfDay || candidate.weather !== previous.weather) {
    score += 1;
  }
  if (candidate.castKey !== previous.castKey) score += 1;
  if (candidate.colorKey !== previous.colorKey) score += 1;
  if (candidate.structureKey !== previous.structureKey) score += 1;
  if (candidate.cameraKey !== previous.cameraKey) score += 1;
  if (candidate.audioKey !== previous.audioKey) score += 1;
  if (candidate.titleKey !== previous.titleKey) score += 1;
  return score;
}

/** Compute overlap ratio (0..1) between two actor cast lists. */
export function computeCastOverlapRatio(a: readonly string[], bKey: string): number {
  if (a.length === 0 || !bKey) return 0;
  const setB = new Set(bKey.split(',').filter(Boolean));
  let overlap = 0;
  for (const id of a) {
    if (setB.has(id)) overlap += 1;
  }
  return overlap / a.length;
}

interface TitleTemplate {
  id: string;
  en: string;
  badgeId: string;
  badgeEn: string;
}

const MODE_TITLE_TEMPLATES: Record<AutoEduModeId, TitleTemplate[]> = {
  guess_sound: [
    { id: 'Tebak Suara Siapa Ini? #{n}', en: 'Guess the Sound! #{n}', badgeId: 'TEBAK SUARA', badgeEn: 'WHO SOUND?' },
    { id: 'Suara Misteri Kendaraan & Karakter! #{n}', en: 'Mystery Vehicle & Hero Sounds! #{n}', badgeId: '3-2-1 TEBAK', badgeEn: '3-2-1 GUESS' },
    { id: 'Dengar & Tebak Sebelum 3 Detik! #{n}', en: 'Listen & Guess in 3 Seconds! #{n}', badgeId: 'KUIS AUDIO', badgeEn: 'AUDIO QUIZ' },
    { id: 'Siapa yang Bunyi Seperti Ini? #{n}', en: 'Who Makes This Sound? #{n}', badgeId: 'SUARA UNIK', badgeEn: 'SOUND QUIZ' },
  ],
  traffic_light: [
    { id: 'Lampu Merah, Lampu Hijau! #{n}', en: 'Red Light, Green Light Race! #{n}', badgeId: 'STOP / GAS', badgeEn: 'RED / GREEN' },
    { id: 'Siapa Patuh Lampu Lalu Lintas? #{n}', en: 'Who Obeys the Traffic Light? #{n}', badgeId: 'BELAJAR WARNA', badgeEn: 'COLOR RACE' },
    { id: 'Awas Lampu Merah! Jangan Kebablasan #{n}', en: 'Watch Out! Red Light Challenge #{n}', badgeId: 'LAMPU MERAH', badgeEn: 'STOP NOW!' },
    { id: 'Balapan Edukasi Warna Lampu #{n}', en: 'Traffic Light Colors Challenge #{n}', badgeId: 'HIJAU JALAN', badgeEn: 'GREEN GO!' },
  ],
  math_race: [
    { id: 'Ayo Hitung & Tambah Balapan! #{n}', en: 'Count & Add Vehicle Race! #{n}', badgeId: 'HITUNG 1-20', badgeEn: 'MATH RACE' },
    { id: 'Belajar Berhitung Seru 1–20! #{n}', en: 'Fun Counting Challenge 1–20! #{n}', badgeId: 'TAMBAH SERU', badgeEn: 'LET’S COUNT' },
    { id: 'Berapa Jumlah Semuanya? #{n}', en: 'How Many Are There? #{n}', badgeId: 'MATEMATIKA', badgeEn: 'ADD IT UP' },
    { id: 'Tebak Hasil Hitungan Cepat! #{n}', en: 'Quick Kids Math Quiz! #{n}', badgeId: 'ANGKA AJAIB', badgeEn: 'NUMBERS' },
  ],
  compare_race: [
    { id: 'Mana yang Lebih Cepat & Besar? #{n}', en: 'Which Is Faster & Bigger? #{n}', badgeId: 'CEPAT vs LAMBAT', badgeEn: 'FAST vs SLOW' },
    { id: 'Adu Besar vs Kecil! #{n}', en: 'Big vs Small Showdown! #{n}', badgeId: 'BESAR vs KECIL', badgeEn: 'BIG vs SMALL' },
    { id: 'Tebak Pemenang Balapan Ini! #{n}', en: 'Pick the Winner Before the Race! #{n}', badgeId: 'DUEL SERU', badgeEn: 'WHO WINS?' },
    { id: 'Siapa Paling Cepat di Lintasan? #{n}', en: 'Fastest on the Track! #{n}', badgeId: 'BALAP EDU', badgeEn: 'SPEED QUIZ' },
  ],
  habitat_sort: [
    { id: 'Antar ke Tempatnya yang Benar! #{n}', en: 'Where Does It Belong? #{n}', badgeId: 'HABITAT', badgeEn: 'SORT IT!' },
    { id: 'Tebak Rumah & Tugas Kendaraan #{n}', en: 'Find the Right Home & Job! #{n}', badgeId: 'PROFESI', badgeEn: 'JOBS & HOMES' },
    { id: 'Laut, Langit, atau Ladang? #{n}', en: 'Sea, Sky, or Farm? #{n}', badgeId: 'PILIH ZONA', badgeEn: 'WHERE TO GO' },
    { id: 'Misi Antar Edukasi Anak #{n}', en: 'Kids Sorting Rescue Mission #{n}', badgeId: 'MISI ANTAR', badgeEn: 'RESCUE SORT' },
  ],
  marathon: [
    { id: 'Marathon Edukasi Anak Super Lengkap! #{n}', en: 'Mega Kids Learning Marathon! #{n}', badgeId: 'MARATHON', badgeEn: 'MEGA MIX' },
    { id: '5 Game Belajar Seru dalam 1 Video #{n}', en: '5 Fun Learning Games in 1! #{n}', badgeId: '5 IN 1 EDU', badgeEn: '5 IN 1' },
    { id: 'Kompilasi Tebak Suara, Warna & Hitung #{n}', en: 'Sounds, Colors & Math Mix! #{n}', badgeId: 'KOMPILASI', badgeEn: 'SUPER MIX' },
    { id: 'Belajar Sambil Bermain Tanpa Henti #{n}', en: 'Non-Stop Kids Quiz Show #{n}', badgeId: 'EDUKASI PRO', badgeEn: 'KIDS SHOW' },
  ],
};

function buildTitleAndBadge(
  mode: AutoEduModeId,
  lang: EpisodeLang,
  templateIdx: number,
  episodeNumber: number,
): { title: string; badge: string } {
  const pool = MODE_TITLE_TEMPLATES[mode];
  const tpl = pool[Math.abs(templateIdx) % pool.length];
  const raw = lang === 'en' ? tpl.en : tpl.id;
  return {
    title: raw.replace('#{n}', `#${episodeNumber}`),
    badge: lang === 'en' ? tpl.badgeEn : tpl.badgeId,
  };
}

export class EpisodeHistoryLedger {
  private entries: EpisodeFingerprint[] = [];
  private readonly maxEntries: number;
  private readonly storageKey: string;

  constructor(maxEntries = DEFAULT_HISTORY_LIMIT, storageKey = EPISODE_HISTORY_STORAGE_KEY) {
    this.maxEntries = Math.max(10, maxEntries);
    this.storageKey = storageKey;
  }

  public load(): this {
    try {
      if (typeof localStorage === 'undefined') return this;
      const raw = localStorage.getItem(this.storageKey);
      if (!raw) return this;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        this.entries = parsed
          .filter((e): e is EpisodeFingerprint => Boolean(e && typeof e.hash === 'string' && typeof e.mapId === 'string'))
          .slice(-this.maxEntries);
      }
    } catch {
      // Ignore corrupt storage
    }
    return this;
  }

  public save(): void {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(this.storageKey, JSON.stringify(this.entries.slice(-this.maxEntries)));
    } catch {
      // Ignore quota errors
    }
  }

  public getAll(): readonly EpisodeFingerprint[] {
    return this.entries;
  }

  public getLatest(): EpisodeFingerprint | null {
    return this.entries.length > 0 ? this.entries[this.entries.length - 1] : null;
  }

  public hasHash(hash: string): boolean {
    return this.entries.some((e) => e.hash === hash);
  }

  public record(fp: EpisodeFingerprint, persist = true): void {
    this.entries.push(fp);
    if (this.entries.length > this.maxEntries) {
      this.entries = this.entries.slice(-this.maxEntries);
    }
    if (persist) this.save();
  }

  public clear(persist = true): void {
    this.entries = [];
    if (persist) this.save();
  }

  public count(): number {
    return this.entries.length;
  }
}

export interface GenerateEpisodeOptions {
  mode: AutoEduModeId;
  format: EpisodeFormatPreset;
  lang: EpisodeLang;
  baseSeed?: number;
  history?: readonly EpisodeFingerprint[];
  minDiversityScore?: number;
  maxAttempts?: number;
  roundCountOverride?: number;
  availableMusicTrackIds?: readonly string[];
  nowMs?: number;
}

function getDefaultRoundCount(mode: AutoEduModeId, format: EpisodeFormatPreset): number {
  if (mode === 'marathon') return format === 'short_9_16' ? 5 : 10;
  return format === 'short_9_16' ? 4 : 8;
}

function getCastSize(mode: AutoEduModeId, roundCount: number): number {
  if (mode === 'traffic_light') return Math.min(5, Math.max(4, roundCount));
  if (mode === 'guess_sound') return Math.min(18, Math.max(6, roundCount * 3));
  if (mode === 'compare_race') return Math.min(16, Math.max(6, roundCount * 2));
  if (mode === 'marathon') return Math.min(18, Math.max(10, roundCount * 2));
  return Math.min(12, Math.max(4, roundCount));
}

function getMapPoolForMode(mode: AutoEduModeId, activeModes: AutoEduSingleModeId[]): MapPresetId[] {
  if (mode !== 'marathon') return MODE_MAP_POOLS[mode];
  const merged = new Set<MapPresetId>();
  for (const m of activeModes) {
    for (const id of MODE_MAP_POOLS[m]) merged.add(id);
  }
  return [...merged];
}

function buildCandidateEpisode(
  seed: number,
  opts: GenerateEpisodeOptions,
  episodeNumber: number,
): EpisodeSpec {
  const rng = createSeededRng(seed);
  const roundCount = opts.roundCountOverride ?? getDefaultRoundCount(opts.mode, opts.format);

  // Determine active sub-mode order (marathon shuffles all 5 unique modes)
  const activeModes: AutoEduSingleModeId[] =
    opts.mode === 'marathon'
      ? shuffleWithRng(ALL_AUTO_EDU_SINGLE_MODES, rng)
      : [opts.mode];

  // Dim 1: Map & Atmosphere
  const mapPool = getMapPoolForMode(opts.mode, activeModes);
  const mapId = mapPool[Math.floor(rng() * mapPool.length)];
  const timeOfDay = ALL_TIMES_OF_DAY[Math.floor(rng() * ALL_TIMES_OF_DAY.length)];
  const weather = rng() < 0.72 ? ALL_WEATHERS[0] : ALL_WEATHERS[1];

  // Dim 2: Cast / Actors (draw without replacement from all 39 sound-mapped objects)
  const castCount = Math.min(ALL_SOUND_ACTOR_IDS.length, getCastSize(opts.mode, roundCount));
  const actorIds = shuffleWithRng(ALL_SOUND_ACTOR_IDS, rng).slice(0, castCount);

  // Dim 3: Color Palette
  const colors = shuffleWithRng(AUTO_EDU_COLORS, rng).slice(0, Math.min(6, AUTO_EDU_COLORS.length));

  // Dim 4: Structure & Balanced Answer Slots
  const answerSlots = buildBalancedAnswerSlots(roundCount, 3, rng);
  const roundSeeds = Array.from({ length: roundCount }, () => Math.floor(rng() * 0x7fffffff));

  // Dim 5: Camera Sequence (avoid identical consecutive shot)
  const cameraSequence: AutoEduCameraShot[] = ['intro_orbit'];
  while (cameraSequence.length < roundCount + 2) {
    const pick = AUTO_EDU_CAMERA_POOL[Math.floor(rng() * AUTO_EDU_CAMERA_POOL.length)];
    if (pick !== cameraSequence[cameraSequence.length - 1]) {
      cameraSequence.push(pick);
    }
  }

  // Dim 6: Music, Praise, Hook, CTA variants
  const musicPool =
    opts.availableMusicTrackIds && opts.availableMusicTrackIds.length > 0
      ? opts.availableMusicTrackIds
      : AUTO_EDU_MUSIC_TRACK_IDS;
  const musicTrackId = musicPool[Math.floor(rng() * musicPool.length)];
  const praiseVariant = Math.floor(rng() * 6);
  const hookVariant = Math.floor(rng() * 5);
  const ctaVariant = Math.floor(rng() * 4);

  // Dim 7: Title & Thumbnail Badge
  const titleTemplateIndex = Math.floor(rng() * MODE_TITLE_TEMPLATES[opts.mode].length);
  const { title, badge } = buildTitleAndBadge(opts.mode, opts.lang, titleTemplateIndex, episodeNumber);

  const castKey = [...actorIds].sort().join(',');
  const colorKey = colors.map((c) => c.key).join(',');
  const structureKey = `${activeModes.join('>')}|${answerSlots.join('')}|${roundSeeds.slice(0, 3).join('-')}`;
  const cameraKey = cameraSequence.join('>');
  const audioKey = `${musicTrackId}|${opts.lang}|${praiseVariant}|${hookVariant}|${ctaVariant}`;
  const titleKey = `${titleTemplateIndex}|${badge}`;

  const rawHashInput = [
    opts.mode,
    opts.format,
    mapId,
    timeOfDay,
    weather,
    castKey,
    colorKey,
    structureKey,
  ].join('||');
  const hash = hashString32(rawHashInput);

  const fingerprint: EpisodeFingerprint = {
    hash,
    seed: seed >>> 0,
    mode: opts.mode,
    activeModes,
    mapId,
    timeOfDay,
    weather,
    castKey,
    colorKey,
    structureKey,
    cameraKey,
    audioKey,
    titleKey,
    createdAt: opts.nowMs ?? Date.now(),
  };

  return {
    seed: seed >>> 0,
    seedCode: formatEpisodeSeedCode(seed),
    mode: opts.mode,
    activeModes,
    format: opts.format,
    lang: opts.lang,
    roundCount,
    mapId,
    timeOfDay,
    weather,
    actorIds,
    colors,
    answerSlots,
    roundSeeds,
    cameraSequence,
    musicTrackId,
    praiseVariant,
    hookVariant,
    ctaVariant,
    title,
    thumbnailBadge: badge,
    titleTemplateIndex,
    diversityScore: 7,
    fingerprint,
  };
}

/**
 * Generates a unique, reproducible EpisodeSpec guaranteed (within attempt budget)
 * to avoid duplicate fingerprints and maximize diversity across all 7 dimensions.
 */
export function generateUniqueEpisodeSpec(opts: GenerateEpisodeOptions): EpisodeSpec {
  const history = opts.history ?? [];
  const latest = history.length > 0 ? history[history.length - 1] : null;
  const recentHashes = new Set(history.map((h) => h.hash));
  const minScore = opts.minDiversityScore ?? DEFAULT_MIN_DIVERSITY_SCORE;
  const maxAttempts = Math.max(1, opts.maxAttempts ?? 25);
  const startSeed = (opts.baseSeed ?? Math.floor((opts.nowMs ?? Date.now()) ^ (Math.random() * 0x7fffffff))) >>> 0;
  const episodeNumber = history.length + 1;

  let best: EpisodeSpec | null = null;
  let bestScore = -1;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const candidateSeed = (Math.imul(startSeed + attempt * 2654435761, 1597334677) >>> 0) || attempt + 1;
    const candidate = buildCandidateEpisode(candidateSeed, opts, episodeNumber);
    const hashUsed = recentHashes.has(candidate.fingerprint.hash);
    const score = computeDiversityScore(candidate.fingerprint, latest);
    const mapRepeated = latest ? candidate.mapId === latest.mapId : false;
    const castTooSimilar = latest ? computeCastOverlapRatio(candidate.actorIds, latest.castKey) > 0.35 : false;
    candidate.diversityScore = score;

    if (!hashUsed && score >= minScore && !mapRepeated && !castTooSimilar) {
      return candidate;
    }

    // Track strongest fallback candidate (prefer unused hash, then higher diversity score)
    const effectiveRank = (hashUsed ? -10 : 0) + score + (mapRepeated ? -1 : 1) + (castTooSimilar ? -0.5 : 0.5);
    if (effectiveRank > bestScore) {
      bestScore = effectiveRank;
      best = candidate;
    }
  }

  return best ?? buildCandidateEpisode(startSeed, opts, episodeNumber);
}

/** Generate a batch queue of N consecutive unique episodes ready for auto-recording. */
export function generateBatchEpisodeQueue(
  count: number,
  opts: Omit<GenerateEpisodeOptions, 'history'> & { initialHistory?: readonly EpisodeFingerprint[] },
): EpisodeSpec[] {
  const safeCount = Math.max(1, Math.min(50, Math.floor(count)));
  const runningHistory: EpisodeFingerprint[] = [...(opts.initialHistory ?? [])];
  const baseSeed = (opts.baseSeed ?? 0x51a7c3) >>> 0;
  const queue: EpisodeSpec[] = [];

  for (let i = 0; i < safeCount; i++) {
    const ep = generateUniqueEpisodeSpec({
      ...opts,
      baseSeed: (baseSeed + Math.imul(i + 1, 0x9e3779b1)) >>> 0,
      history: runningHistory,
    });
    queue.push(ep);
    runningHistory.push(ep.fingerprint);
  }
  return queue;
}
