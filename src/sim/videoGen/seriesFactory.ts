import {
  buildEndCtaText,
  buildGuessPrompt,
  type EndCtaText,
  type ShowGuessPrompt,
} from '../showEngagement.ts';
import { getVideoGenModeMeta } from './modes.ts';
import { sanitizeFileName } from './planner.ts';
import type { VideoGenConfig, VideoGenMode } from './types.ts';

export const VIDEO_GEN_HOOK_SEC = 2.0;
export const VIDEO_GEN_END_CTA_SEC = 3.2;
export const MIN_SERIES_COUNT = 1;
export const MAX_SERIES_COUNT = 10;

export interface SeriesActorOption {
  assetId: string;
  name: string;
}

export interface SeriesPresetOptions {
  baseConfig: VideoGenConfig;
  count: number;
  availableMapIds: readonly string[];
  availableActors: readonly SeriesActorOption[];
  seed?: number;
  ensureHook?: boolean;
}

export interface SeriesJobItem {
  id: string;
  index: number;
  total: number;
  mapId: string;
  actorId: string;
  actorName: string;
  seed: number;
  title: string;
  hasHook: boolean;
  hasAdFallback: boolean;
  hasEndCta: boolean;
  config: VideoGenConfig;
}

export interface FactoryHookOverlayState {
  badgeText: string;
  title: string;
  subtitle: string;
  prompt: ShowGuessPrompt;
  progress01: number;
  flash01: number;
}

function nextRand(state: { s: number }): number {
  state.s = (Math.imul(state.s, 1664525) + 1013904223) >>> 0;
  return state.s / 0xffffffff;
}

function shuffleDeterministic<T>(items: readonly T[], rngState: { s: number }): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(nextRand(rngState) * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function resolveGuessKind(mode: VideoGenMode): 'win' | 'escape' | 'pass' {
  if (mode === 'escape_run' || mode === 'fragile_bridge' || mode === 'rescue_team') return 'escape';
  if (mode === 'squeeze_gate') return 'pass';
  return 'win';
}

function resolveContenderCount(mode: VideoGenMode): 2 | 3 {
  return mode === 'tug_of_war' ? 2 : 3;
}

export function isVideoGenHookActive(
  timeSec: number,
  includeHook: boolean | undefined,
  durationSec: number,
): boolean {
  return Boolean(includeHook) && durationSec >= 10 && timeSec >= 0 && timeSec < VIDEO_GEN_HOOK_SEC;
}

export function isVideoGenEndCtaActive(
  timeSec: number,
  includeHook: boolean | undefined,
  durationSec: number,
): boolean {
  return Boolean(includeHook) && durationSec >= 8 && timeSec >= durationSec - VIDEO_GEN_END_CTA_SEC;
}

/**
 * Builds the 2-second climax retention hook using shared `showEngagement` prompts
 * so every Automatic VideoGen mode follows the channel's monetization & CTA standard.
 */
export function buildHookBannerForConfig(
  cfg: VideoGenConfig,
  timeSec: number,
  actorLabel?: string,
): FactoryHookOverlayState {
  const isId = cfg.lang === 'id';
  const kind = resolveGuessKind(cfg.mode);
  const contenderCount = resolveContenderCount(cfg.mode);
  const heroLbl = (actorLabel && actorLabel.trim()) || (isId ? 'Jagoan' : 'Hero');
  const contenders =
    contenderCount === 2
      ? [
          { label: isId ? 'KIRI' : 'LEFT', colorHex: '#f97316' },
          { label: isId ? 'KANAN' : 'RIGHT', colorHex: '#38bdf8' },
        ]
      : [
          { label: heroLbl, colorHex: '#facc15' },
          { label: isId ? 'Pesaing A' : 'Rival A', colorHex: '#ec4899' },
          { label: isId ? 'Pesaing B' : 'Rival B', colorHex: '#38bdf8' },
        ];
  const prompt = buildGuessPrompt(contenders, cfg.lang, kind);
  const progress01 = Math.max(0, Math.min(1, timeSec / VIDEO_GEN_HOOK_SEC));
  const flash01 = progress01 < 0.16 ? 1 - progress01 / 0.16 : 0;

  let title = prompt.title;
  if (cfg.mode === 'crash_edu_race') {
    title = isId ? 'TEBAK JAWABAN & SIAPA MENANG?' : 'GUESS THE ANSWER & WINNER!';
  } else if (cfg.mode === 'domino_chain') {
    title = isId ? 'BERAPA DOMINO YANG RUNTUH?' : 'HOW MANY DOMINOS WILL FALL?';
  }

  return {
    badgeText: isId ? '🔥 KLIMAKS • 2 DETIK PEMBUKA' : '🔥 HIGHLIGHT HOOK • 2S INTRO',
    title,
    subtitle: prompt.subtitle,
    prompt,
    progress01,
    flash01,
  };
}

export function buildFactoryEndCta(cfg: VideoGenConfig): EndCtaText {
  return buildEndCtaText(cfg.lang);
}

/**
 * Generates 1..10 unique Content Factory episodes with distinct maps (never repeating
 * consecutive maps), varied hero actors, deterministic seeds, and baked hook/CTA flags.
 */
export function buildContentSeriesPresets(opts: SeriesPresetOptions): SeriesJobItem[] {
  const count = Math.max(MIN_SERIES_COUNT, Math.min(MAX_SERIES_COUNT, Math.round(opts.count)));
  const mapsPool = opts.availableMapIds.length > 0 ? opts.availableMapIds : ['mega_ramp'];
  const actorsPool: readonly SeriesActorOption[] =
    opts.availableActors.length > 0
      ? opts.availableActors
      : [{ assetId: 'supercar_svj', name: 'Aventador SVJ' }];
  const seedBase = ((opts.seed ?? 2026) >>> 0) || 2026;
  const rng = { s: seedBase };

  let shuffledMaps = shuffleDeterministic(mapsPool, rng);
  let shuffledActors = shuffleDeterministic(actorsPool, rng);
  const modeMeta = getVideoGenModeMeta(opts.baseConfig.mode);
  const includeHook = opts.ensureHook !== false;
  const jobs: SeriesJobItem[] = [];
  let prevMap = '';

  for (let i = 0; i < count; i++) {
    if (i > 0 && i % shuffledMaps.length === 0) {
      shuffledMaps = shuffleDeterministic(mapsPool, rng);
    }
    let mapId = shuffledMaps[i % shuffledMaps.length];
    if (mapId === prevMap && shuffledMaps.length > 1) {
      mapId = shuffledMaps[(i + 1) % shuffledMaps.length];
    }
    prevMap = mapId;

    if (i > 0 && i % shuffledActors.length === 0) {
      shuffledActors = shuffleDeterministic(actorsPool, rng);
    }
    const actor = shuffledActors[i % shuffledActors.length];
    const epSeed = (seedBase + (i + 1) * 7919) >>> 0;
    const epNum = String(i + 1).padStart(2, '0');
    const ratioTag = opts.baseConfig.aspect === '9:16' ? 'shorts-9x16' : 'hd-16x9';
    const outputName = `seri-${epNum}-${modeMeta.fileSlug}-${sanitizeFileName(mapId)}-${sanitizeFileName(actor.assetId)}-${ratioTag}-${Math.round(opts.baseConfig.durationSec)}s`;

    const config: VideoGenConfig = {
      ...opts.baseConfig,
      mapId,
      actorId: actor.assetId,
      seed: epSeed,
      includeHook,
      outputName,
    };

    jobs.push({
      id: `series_${epNum}_${epSeed}`,
      index: i + 1,
      total: count,
      mapId,
      actorId: actor.assetId,
      actorName: actor.name,
      seed: epSeed,
      title: `Ep ${epNum}: ${actor.name} · ${mapId.replace(/_/g, ' ')}`,
      hasHook: includeHook,
      hasAdFallback: true,
      hasEndCta: includeHook,
      config,
    });
  }

  return jobs;
}
