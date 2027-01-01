import type { VideoGenAspect, VideoGenConfig, VideoGenFps, VideoGenPlan, VideoGenResolution } from './types.ts';
import { getVideoGenModeMeta } from './modes.ts';

export const MIN_DURATION_SEC = 5;
export const MAX_DURATION_SEC = 900; // 15 min cap for client-side browser safety

export const DURATION_PRESETS: readonly { label: string; sec: number }[] = [
  { label: '15s', sec: 15 },
  { label: '30s', sec: 30 },
  { label: '60s Shorts', sec: 60 },
  { label: '3 Menit', sec: 180 },
  { label: '5 Menit', sec: 300 },
  { label: '10 Menit', sec: 600 },
];

export const RESOLUTION_SPECS: Readonly<Record<VideoGenResolution, { shortEdge: number; longEdge: number; baseBitrateBps: number; label: string; tag: string }>> = {
  '720p': { shortEdge: 720, longEdge: 1280, baseBitrateBps: 3_200_000, label: '720p HD', tag: '720p' },
  '1080p': { shortEdge: 1080, longEdge: 1920, baseBitrateBps: 6_500_000, label: '1080p Full HD', tag: '1080p' },
  '2k': { shortEdge: 1440, longEdge: 2560, baseBitrateBps: 14_000_000, label: '2K QHD', tag: '2k' },
  '4k': { shortEdge: 2160, longEdge: 3840, baseBitrateBps: 28_000_000, label: '4K UHD', tag: '4k' },
  '8k': { shortEdge: 4320, longEdge: 7680, baseBitrateBps: 65_000_000, label: '8K UHD', tag: '8k' },
};

/**
 * Always resolves strictly even dimensions required by H.264/AV1/VP9/HEVC encoders.
 * Desktop (16:9) output stays 1280×720 up to 7680×4320 even when opened from a phone browser.
 */
export function resolveVideoDimensions(
  aspect: VideoGenAspect,
  resolution: VideoGenResolution,
): { width: number; height: number } {
  const spec = RESOLUTION_SPECS[resolution] ?? RESOLUTION_SPECS['720p'];
  if (aspect === '9:16') return { width: spec.shortEdge, height: spec.longEdge };
  if (aspect === '21:9') {
    const w = spec.longEdge;
    const h = Math.max(2, Math.round((w * 9) / 21 / 2) * 2);
    return { width: w, height: h };
  }
  return { width: spec.longEdge, height: spec.shortEdge };
}

export function resolveBitrateBps(resolution: VideoGenResolution, fps: VideoGenFps): number {
  const spec = RESOLUTION_SPECS[resolution] ?? RESOLUTION_SPECS['720p'];
  return fps === 60 ? Math.round(spec.baseBitrateBps * 1.45) : spec.baseBitrateBps;
}

export function shouldRecommendDiskStreaming(
  resolution: VideoGenResolution,
  durationSec: number,
  estimatedSizeMb: number,
): boolean {
  return (
    estimatedSizeMb >= 80 ||
    durationSec >= 180 ||
    resolution === '2k' ||
    resolution === '4k' ||
    resolution === '8k'
  );
}

export function sanitizeFileName(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
  return cleaned || 'video-studio';
}

export function buildVideoOutputFileName(cfg: VideoGenConfig): string {
  if (cfg.outputName && cfg.outputName.trim().length > 0) {
    const base = sanitizeFileName(cfg.outputName);
    return base.endsWith('.mp4') ? base : `${base}.mp4`;
  }
  const spec = RESOLUTION_SPECS[cfg.resolution] ?? RESOLUTION_SPECS['720p'];
  const ratioTag = cfg.aspect === '9:16' ? 'shorts-9x16' : cfg.aspect === '21:9' ? 'cinema-21x9' : 'hd-16x9';
  const modeTag = getVideoGenModeMeta(cfg.mode).fileSlug;
  const mapTag = sanitizeFileName(cfg.mapId === 'random' ? 'random-map' : cfg.mapId);
  const actorTag = cfg.actorId && cfg.actorId !== 'random' ? `-${sanitizeFileName(cfg.actorId)}` : '';
  const resTag = cfg.resolution === '720p' ? '' : `-${spec.tag}`;
  return `${modeTag}-${mapTag}${actorTag}-${ratioTag}${resTag}-${Math.round(cfg.durationSec)}s-${cfg.fps}fps.mp4`;
}

export function buildVideoGenPlan(cfg: VideoGenConfig): VideoGenPlan {
  const durationSec = Math.max(MIN_DURATION_SEC, Math.min(MAX_DURATION_SEC, Math.round(cfg.durationSec)));
  const fps: VideoGenFps = cfg.fps === 60 ? 60 : 30;
  const spec = RESOLUTION_SPECS[cfg.resolution] ?? RESOLUTION_SPECS['720p'];
  const { width, height } = resolveVideoDimensions(cfg.aspect, cfg.resolution);
  const dt = 1 / fps;
  const totalFrames = durationSec * fps;
  const videoBitrateBps = resolveBitrateBps(cfg.resolution, fps);
  const audioBitrateBps = cfg.includeAudio ? 128_000 : 0;
  const totalBytes = ((videoBitrateBps + audioBitrateBps) / 8) * durationSec;
  const estimatedSizeMb = Math.round((totalBytes / (1024 * 1024)) * 10) / 10;
  const mobileWarning = durationSec >= 180 && (cfg.resolution !== '720p' || fps === 60);
  const highResWarning = cfg.resolution === '2k' || cfg.resolution === '4k' || cfg.resolution === '8k';
  const recommendStreaming = shouldRecommendDiskStreaming(cfg.resolution, durationSec, estimatedSizeMb);

  return {
    width,
    height,
    fps,
    dt,
    durationSec,
    totalFrames,
    videoBitrateBps,
    audioBitrateBps,
    estimatedSizeMb,
    fileName: buildVideoOutputFileName({ ...cfg, durationSec, fps }),
    mobileWarning,
    highResWarning,
    recommendStreaming,
    resolutionLabel: spec.label,
  };
}

export function computeEtaSec(frame: number, totalFrames: number, elapsedSec: number): number {
  if (frame <= 0 || elapsedSec <= 0 || frame >= totalFrames) return 0;
  const rate = frame / elapsedSec;
  return Math.max(0, Math.round((totalFrames - frame) / rate));
}
