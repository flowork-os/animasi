import type { MusicTrackItem } from './types.ts';

export function clampVolumeUnit(v: number): number {
  if (!Number.isFinite(v)) return 0;
  return Math.max(0, Math.min(1, v));
}

export function computeIndependentBusGains(opts: {
  muted: boolean;
  gameVolume?: number;
  masterVolume?: number;
  engineVolume?: number;
  sfxVolume?: number;
  ambientVolume?: number;
  musicVolume: number;
  duckingActive?: boolean;
  speechDucking?: boolean;
}): {
  master: number;
  engine: number;
  sfx: number;
  ambient: number;
  music: number;
  gameGain: number;
  musicGain: number;
} {
  if (opts.muted) {
    return { master: 0, engine: 0, sfx: 0, ambient: 0, music: 0, gameGain: 0, musicGain: 0 };
  }
  const master = clampVolumeUnit(opts.gameVolume ?? opts.masterVolume ?? 1);
  const ducking = Boolean(opts.duckingActive ?? opts.speechDucking);
  const duck = ducking ? 0.35 : 1;
  const musicGain = clampVolumeUnit(opts.musicVolume) * (ducking ? 0.45 : 1);
  return {
    master,
    engine: clampVolumeUnit(opts.engineVolume ?? 1) * master * duck,
    sfx: clampVolumeUnit(opts.sfxVolume ?? 1) * master,
    ambient: clampVolumeUnit(opts.ambientVolume ?? 1) * master * duck,
    music: musicGain * master,
    gameGain: master,
    musicGain,
  };
}

export function computeBufferResumeOffset(
  currentOffsetOrTime: number,
  startedAtOrDuration: number,
  nowCtxTime?: number,
  durationSec?: number,
  loop = true,
): number {
  if (typeof nowCtxTime === 'number' && typeof durationSec === 'number') {
    if (!Number.isFinite(durationSec) || durationSec <= 0) return 0;
    const elapsed = Math.max(0, nowCtxTime - startedAtOrDuration);
    const total = Math.max(0, currentOffsetOrTime) + elapsed;
    return loop ? total % durationSec : Math.min(durationSec, total);
  }
  const duration = startedAtOrDuration;
  const currentTime = currentOffsetOrTime;
  if (!Number.isFinite(duration) || duration <= 0) return 0;
  if (!Number.isFinite(currentTime) || currentTime < 0) return 0;
  return currentTime % duration;
}

export function shouldAutoLoopSingleTrack(trackCount: number, loopSetting: boolean): boolean {
  return loopSetting || trackCount === 1;
}

export function resolveIndexAfterTrackRemoval(currentIdx: number, removedIdx: number, nextLength: number): number {
  if (nextLength <= 0) return 0;
  if (removedIdx < currentIdx) return Math.max(0, currentIdx - 1);
  if (currentIdx >= nextLength) return nextLength - 1;
  return Math.max(0, currentIdx);
}

export async function fetchFolderMusicTracks(): Promise<MusicTrackItem[]> {
  try {
    const res = await fetch('/music/index.json', { cache: 'no-store' });
    if (!res.ok) return [];
    const data = await res.json();
    const arr = Array.isArray(data) ? data : Array.isArray(data?.tracks) ? data.tracks : [];
    return arr
      .map((entry: unknown, idx: number): MusicTrackItem | null => {
        if (typeof entry === 'string') {
          const clean = entry.replace(/^\//, '');
          return {
            id: `folder_${idx}_${clean}`,
            title: clean.replace(/\.[^.]+$/, ''),
            url: `/music/${encodeURIComponent(clean)}`,
            source: 'folder',
          };
        }
        if (entry && typeof entry === 'object') {
          const obj = entry as Record<string, unknown>;
          const file = String(obj.file ?? obj.filename ?? obj.url ?? '');
          const url = file.startsWith('/') || file.startsWith('http') ? file : `/music/${encodeURIComponent(file)}`;
          return {
            id: String(obj.id ?? `folder_${idx}_${file}`),
            title: String(obj.title ?? file.replace(/\.[^.]+$/, '')),
            url,
            source: 'folder',
            artist: obj.artist ? String(obj.artist) : undefined,
          };
        }
        return null;
      })
      .filter((x): x is MusicTrackItem => Boolean(x));
  } catch {
    return [];
  }
}

export function mergeFolderAndUploadedTracks(
  folderTracks: MusicTrackItem[],
  uploadedTracks: MusicTrackItem[],
): MusicTrackItem[] {
  const seen = new Set<string>();
  const out: MusicTrackItem[] = [];
  for (const t of [...folderTracks, ...uploadedTracks]) {
    const key = t.url || t.id;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(t);
  }
  return out;
}
