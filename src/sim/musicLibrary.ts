import type { MusicTrackItem } from './types.ts';

export const SUPPORTED_MUSIC_EXTENSIONS = ['.mp3', '.ogg', '.wav', '.m4a', '.aac', '.flac', '.webm'] as const;

export function isSupportedMusicFilename(filename: string): boolean {
  const lower = filename.trim().toLowerCase();
  if (!lower || lower.startsWith('.') || lower === 'index.json' || lower === 'readme.md') {
    return false;
  }
  return SUPPORTED_MUSIC_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

export function formatMusicDisplayName(filename: string): string {
  const base = filename.split('/').pop() ?? filename;
  const withoutExt = base.replace(/\.[^.]+$/, '');
  const cleaned = withoutExt.replace(/[-_]+/g, ' ').replace(/\s+/g, ' ').trim();
  return cleaned || base;
}

export function parseMusicIndex(raw: unknown): MusicTrackItem[] {
  if (!raw || typeof raw !== 'object') return [];
  const obj = raw as { tracks?: unknown };
  if (!Array.isArray(obj.tracks)) return [];
  const out: MusicTrackItem[] = [];
  const seen = new Set<string>();

  for (const entry of obj.tracks) {
    if (typeof entry === 'string') {
      const file = entry.split('/').pop() ?? entry;
      if (!isSupportedMusicFilename(file)) continue;
      const id = `folder:${file}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const ext = file.includes('.') ? file.split('.').pop()!.toLowerCase() : undefined;
      out.push({
        id,
        file,
        name: formatMusicDisplayName(file),
        url: entry.startsWith('/') ? entry : `/music/${encodeURIComponent(file)}`,
        source: 'folder',
        format: ext,
      });
      continue;
    }
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      const rawFile = typeof rec.file === 'string' && rec.file.trim()
        ? rec.file.trim()
        : typeof rec.name === 'string'
          ? rec.name.trim()
          : '';
      const rawUrl = typeof rec.url === 'string' ? rec.url.trim() : '';
      const file = rawFile || (rawUrl ? decodeURIComponent(rawUrl.split('/').pop() ?? '') : '');
      if (!file) continue;
      if (!rawUrl && !isSupportedMusicFilename(file)) continue;
      const id = typeof rec.id === 'string' && rec.id.trim() ? rec.id.trim() : `folder:${file}`;
      if (seen.has(id)) continue;
      seen.add(id);
      const ext = typeof rec.format === 'string' && rec.format.trim()
        ? rec.format.trim().toLowerCase()
        : file.includes('.')
          ? file.split('.').pop()!.toLowerCase()
          : undefined;
      out.push({
        id,
        file,
        name: typeof rec.name === 'string' && rec.name.trim() ? rec.name.trim() : formatMusicDisplayName(file),
        url: rawUrl || `/music/${encodeURIComponent(file)}`,
        source: 'folder',
        format: ext,
        sizeBytes: typeof rec.sizeBytes === 'number' ? rec.sizeBytes : undefined,
      });
    }
  }
  return out;
}

export function mergeFolderAndUploadedTracks(
  folderTracks: MusicTrackItem[],
  currentTracks: MusicTrackItem[],
): MusicTrackItem[] {
  const uploads = currentTracks.filter((t) => t.source === 'upload' || !t.id.startsWith('folder:'));
  const seenUrls = new Set<string>();
  const out: MusicTrackItem[] = [];
  for (const t of folderTracks) {
    seenUrls.add(t.url);
    out.push({ ...t, source: 'folder' });
  }
  for (const t of uploads) {
    if (seenUrls.has(t.url)) continue;
    out.push({ ...t, source: 'upload' });
  }
  return out;
}

export function shouldAutoLoopSingleTrack(trackCount: number, loopMusic: boolean): boolean {
  return loopMusic && trackCount === 1;
}

export async function fetchFolderMusicTracks(): Promise<MusicTrackItem[]> {
  try {
    const res = await fetch('/music/index.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data: unknown = await res.json();
    return parseMusicIndex(data);
  } catch {
    return [];
  }
}

export function clampVolumeUnit(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, val));
}

export function computeIndependentBusGains(opts: {
  muted: boolean;
  gameVolume: number;
  musicVolume: number;
  speechDucking: boolean;
}): { gameGain: number; musicGain: number } {
  if (opts.muted) {
    return { gameGain: 0, musicGain: 0 };
  }
  const gameGain = clampVolumeUnit(opts.gameVolume);
  const duck = opts.speechDucking ? 0.28 : 1.0;
  const musicGain = clampVolumeUnit(opts.musicVolume) * duck;
  return { gameGain, musicGain };
}

/** Computes exact elapsed offset (seconds) when pausing/restarting a Web Audio buffer track. */
export function computeBufferResumeOffset(
  prevOffsetSec: number,
  startedAtSec: number,
  nowSec: number,
  durationSec: number,
  loop: boolean,
): number {
  if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
  const base = Number.isFinite(prevOffsetSec) && prevOffsetSec > 0 ? prevOffsetSec : 0;
  const elapsed = Number.isFinite(nowSec) && Number.isFinite(startedAtSec) && nowSec > startedAtSec
    ? nowSec - startedAtSec
    : 0;
  const total = base + elapsed;
  if (loop) {
    return total % durationSec;
  }
  return Math.max(0, Math.min(durationSec, total));
}

/** Keeps activeTrackIdx valid when removing any track from the playlist. */
export function resolveIndexAfterTrackRemoval(
  activeIdx: number,
  removedIdx: number,
  nextLength: number,
): number {
  if (nextLength <= 0) return -1;
  if (activeIdx < 0) return 0;
  if (removedIdx < activeIdx) return Math.max(0, activeIdx - 1);
  if (activeIdx >= nextLength) return 0;
  return activeIdx;
}
