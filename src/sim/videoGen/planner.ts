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

/**
 * Always resolves strictly even dimensions required by H.264/AVC encoders.
 * Desktop (16:9) output stays 1280x720 or 1920x1080 even when generated from a phone browser.
 */
export function resolveVideoDimensions(
  aspect: VideoGenAspect,
  resolution: VideoGenResolution,
): { width: number; height: number } {
  const shortEdge = resolution === '1080p' ? 1080 : 720;
  const longEdge = resolution === '1080p' ? 1920 : 1280;
  return aspect === '9:16'
    ? { width: shortEdge, height: longEdge }
    : { width: longEdge, height: shortEdge };
}

export function resolveBitrateBps(resolution: VideoGenResolution, fps: VideoGenFps): number {
  const base = resolution === '1080p' ? 6_500_000 : 3_200_000;
  return fps === 60 ? Math.round(base * 1.45) : base;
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
  const ratioTag = cfg.aspect === '9:16' ? 'shorts-9x16' : 'hd-16x9';
  const modeTag = getVideoGenModeMeta(cfg.mode).fileSlug;
  const mapTag = sanitizeFileName(cfg.mapId === 'random' ? 'random-map' : cfg.mapId);
  const actorTag = cfg.actorId && cfg.actorId !== 'random' ? `-${sanitizeFileName(cfg.actorId)}` : '';
  return `${modeTag}-${mapTag}${actorTag}-${ratioTag}-${Math.round(cfg.durationSec)}s-${cfg.fps}fps.mp4`;
}

export function buildVideoGenPlan(cfg: VideoGenConfig): VideoGenPlan {
  const durationSec = Math.max(MIN_DURATION_SEC, Math.min(MAX_DURATION_SEC, Math.round(cfg.durationSec)));
  const fps: VideoGenFps = cfg.fps === 60 ? 60 : 30;
  const { width, height } = resolveVideoDimensions(cfg.aspect, cfg.resolution);
  const dt = 1 / fps;
  const totalFrames = durationSec * fps;
  const videoBitrateBps = resolveBitrateBps(cfg.resolution, fps);
  const audioBitrateBps = cfg.includeAudio ? 128_000 : 0;
  const totalBytes = ((videoBitrateBps + audioBitrateBps) / 8) * durationSec;
  const estimatedSizeMb = Math.round((totalBytes / (1024 * 1024)) * 10) / 10;
  const mobileWarning = durationSec >= 180 && (cfg.resolution === '1080p' || fps === 60);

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
  };
}

export function computeEtaSec(frame: number, totalFrames: number, elapsedSec: number): number {
  if (frame <= 0 || elapsedSec <= 0 || frame >= totalFrames) return 0;
  const rate = frame / elapsedSec;
  return Math.max(0, Math.round((totalFrames - frame) / rate));
}
