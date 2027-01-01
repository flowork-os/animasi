import type { BatchJobStatus } from '../videoGen/batchQueue.ts';
import { buildUniqueDirectorSettings, hashSongSeed } from './director.ts';
import { parseVClipLyrics } from './lyrics.ts';
import { applyRandomStyleRoll } from './randomRoll.ts';
import { buildDefaultVClipStoryboard } from './storyboard.ts';
import type { VClipAudioAnalysis, VClipProjectConfig } from './types.ts';

export type VClipBatchOutputPreset = 'both' | 'full_16x9' | 'chorus_9x16';

export interface VClipBatchFileRef {
  name: string;
  kind: 'audio' | 'lyric';
}

export interface VClipBatchPair {
  id: string;
  baseName: string;
  title: string;
  audioName: string;
  lyricName: string | null;
  seed: number;
  outputs: Array<'full_16x9' | 'chorus_9x16'>;
}

export interface VClipBatchEntry {
  pair: VClipBatchPair;
  status: BatchJobStatus;
  progressPercent?: number;
  error?: string;
  impressionsAdded?: number;
  deckCount?: number;
}

export interface VClipBatchSummary {
  total: number;
  pending: number;
  active: number;
  done: number;
  failed: number;
  cancelled: number;
}

const AUDIO_EXT_RE = /\.(mp3|wav|m4a|ogg|flac|aac)$/i;
const LYRIC_EXT_RE = /\.(lrc|srt|txt)$/i;

export function classifyVClipBatchFile(name: string): 'audio' | 'lyric' | null {
  if (AUDIO_EXT_RE.test(name)) return 'audio';
  if (LYRIC_EXT_RE.test(name)) return 'lyric';
  return null;
}

export function stripVClipFileExt(name: string): string {
  return name.replace(/\.[^.]+$/, '').trim();
}

export function normalizePairStem(name: string): string {
  return stripVClipFileExt(name)
    .toLowerCase()
    .replace(/([_\-\s]+(lyrics?|lirik|sub|id|en))+$/i, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

export function formatSongTitleFromFile(name: string): string {
  const cleaned = stripVClipFileExt(name).replace(/[_\-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!cleaned) return 'Lagu Tanpa Judul';
  return cleaned.replace(/\b\w/g, (ch) => ch.toUpperCase());
}

/**
 * Matches uploaded audio and lyric files into deterministic batch pairs,
 * assigning each track a unique seeded Director configuration.
 */
export function pairVClipBatchFiles(
  files: readonly VClipBatchFileRef[],
  outputPreset: VClipBatchOutputPreset = 'both',
): VClipBatchPair[] {
  const audios = files.filter((f) => f.kind === 'audio');
  const lyrics = files.filter((f) => f.kind === 'lyric');
  const lyricByStem = new Map<string, VClipBatchFileRef>();
  for (const l of lyrics) {
    const stem = normalizePairStem(l.name);
    if (stem && !lyricByStem.has(stem)) lyricByStem.set(stem, l);
  }
  const outputs: Array<'full_16x9' | 'chorus_9x16'> = outputPreset === 'both'
    ? ['full_16x9', 'chorus_9x16']
    : [outputPreset];

  return audios.map((audio, idx) => {
    const stem = normalizePairStem(audio.name);
    const matched = lyricByStem.get(stem) ?? null;
    const title = formatSongTitleFromFile(audio.name);
    const seed = hashSongSeed(`${title}#${idx + 1}`);
    return {
      id: `vclip_batch_${idx + 1}_${seed}`,
      baseName: stem || `track_${idx + 1}`,
      title,
      audioName: audio.name,
      lyricName: matched?.name ?? null,
      seed,
      outputs: [...outputs],
    };
  });
}

export function createVClipBatchEntries(pairs: readonly VClipBatchPair[]): VClipBatchEntry[] {
  return pairs.map((pair) => ({ pair, status: 'pending', progressPercent: 0 }));
}

export function updateVClipBatchEntry(
  entries: readonly VClipBatchEntry[],
  pairId: string,
  patch: Partial<Omit<VClipBatchEntry, 'pair'>>,
): VClipBatchEntry[] {
  return entries.map((e) => (e.pair.id === pairId ? { ...e, ...patch } : e));
}

export function summarizeVClipBatch(entries: readonly VClipBatchEntry[]): VClipBatchSummary {
  let pending = 0, active = 0, done = 0, failed = 0, cancelled = 0;
  for (const e of entries) {
    if (e.status === 'pending') pending++;
    else if (e.status === 'active') active++;
    else if (e.status === 'done') done++;
    else if (e.status === 'failed') failed++;
    else if (e.status === 'cancelled') cancelled++;
  }
  return { total: entries.length, pending, active, done, failed, cancelled };
}

export function buildBatchProjectConfig(
  template: VClipProjectConfig,
  pair: VClipBatchPair,
  rawLyrics: string,
  analysis: VClipAudioAnalysis,
): VClipProjectConfig {
  const durationSec = Math.max(20, Math.round(analysis.durationSec));
  const baseDirector = buildUniqueDirectorSettings(pair.seed);
  const locks = template.director?.locks ?? {};
  const mixWorldVehicles = template.director?.mixWorldVehicles ?? false;
  const rolled = applyRandomStyleRoll(
    {
      ...template,
      title: pair.title,
      durationSec,
      bpm: analysis.bpm,
      beatTimesSec: analysis.beatTimesSec,
      lyrics: parseVClipLyrics(rawLyrics, durationSec),
      director: { ...baseDirector, locks, mixWorldVehicles },
    },
    pair.seed,
    locks,
  );
  return {
    ...rolled,
    segments: buildDefaultVClipStoryboard(durationSec, rolled.moodId, rolled.cast, analysis),
  };
}
