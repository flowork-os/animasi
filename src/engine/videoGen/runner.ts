import {
  buildVideoGenPlan,
  computeEtaSec,
  type VideoGenConfig,
  type VideoGenPlan,
  type VideoGenProgress,
} from '../../sim/videoGen/index.ts';
import { detectVideoGenCapabilities } from './capabilities.ts';
import { resolveMuxCodecLabel } from './codecCandidates.ts';
import { createOfflineFrameDriver } from './frameDriver.ts';
import { createMp4EncoderSession, triggerBlobDownload } from './muxer.ts';
import { renderOfflineAudioMix } from './offlineAudioMixer.ts';
import type { OpenedStreamFile } from './streamTarget.ts';

async function resolveDefaultMusicUrl(): Promise<string | undefined> {
  try {
    const res = await fetch('/music/index.json');
    if (!res.ok) return undefined;
    const data = (await res.json()) as { tracks?: Array<{ url?: string }> };
    const first = data.tracks?.find((t) => typeof t.url === 'string' && t.url.length > 0);
    return first?.url;
  } catch {
    return undefined;
  }
}

async function acquireWakeLock(): Promise<{ release: () => Promise<void> } | null> {
  try {
    const nav = navigator as unknown as { wakeLock?: { request: (type: 'screen') => Promise<{ release: () => Promise<void> }> } };
    if (nav.wakeLock) return await nav.wakeLock.request('screen');
  } catch {
    // optional enhancement
  }
  return null;
}

export interface VideoGenRunResult {
  fileName: string;
  sizeMb: number;
  plan: VideoGenPlan;
  mapId: string;
  cueCount: number;
  storageMode: 'stream' | 'memory';
  videoCodecLabel: string;
}

export interface RunOfflineVideoGenOptions {
  streamFile?: OpenedStreamFile | null;
}

/**
 * Full client-side MP4 generator pipeline (Cloudflare Pages friendly, zero server needed):
 * capabilities -> fixed-step WebGL frames -> OfflineAudioContext mix -> WebCodecs (H.264/AV1/VP9/HEVC) ->
 * direct `FileSystemWritableFileStream` disk streaming (flat RAM) or Blob auto-download.
 */
export async function runOfflineVideoGen(
  config: VideoGenConfig,
  onProgress: (p: VideoGenProgress) => void,
  signal: AbortSignal,
  options?: RunOfflineVideoGenOptions,
): Promise<VideoGenRunResult> {
  const plan = buildVideoGenPlan(config);
  const streamFile = options?.streamFile ?? null;
  const storageMode: 'stream' | 'memory' = streamFile ? 'stream' : 'memory';
  const startedAt = performance.now();
  const elapsedSec = () => (performance.now() - startedAt) / 1000;

  const emit = (
    phase: VideoGenProgress['phase'],
    frame: number,
    percent: number,
    message: string,
  ) => {
    const el = elapsedSec();
    onProgress({
      phase,
      frame,
      totalFrames: plan.totalFrames,
      elapsedSec: el,
      etaSec: phase === 'rendering_frames' ? computeEtaSec(frame, plan.totalFrames, el) : 0,
      percent: Math.max(0, Math.min(100, Math.round(percent))),
      message,
      storageMode,
    });
  };

  emit('preparing', 0, 1, `Memeriksa dukungan encoder ${plan.resolutionLabel}...`);
  const caps = await detectVideoGenCapabilities(plan.width, plan.height, plan.fps);
  if (!caps.supported) {
    if (streamFile) {
      try { await streamFile.writable.abort(); } catch { /* noop */ }
    }
    throw new Error(caps.reason ?? 'Browser belum mendukung export MP4 offline.');
  }

  const videoCodecLabel = resolveMuxCodecLabel(caps.preferredVideoMuxCodec);
  const wakeLock = await acquireWakeLock();
  let driver: ReturnType<typeof createOfflineFrameDriver> | null = null;
  let session: ReturnType<typeof createMp4EncoderSession> | null = null;

  try {
    if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
    emit(
      'preparing',
      0,
      3,
      `Menyiapkan ${plan.width}×${plan.height} (${plan.fps} fps · ${videoCodecLabel} · ${storageMode === 'stream' ? 'Disk Stream' : 'RAM'})...`,
    );

    driver = createOfflineFrameDriver(config, plan);
    const wantAudio = config.includeAudio && caps.hasAudioEncoder && caps.hasOfflineAudio;
    session = createMp4EncoderSession(plan, caps, wantAudio, streamFile?.writable ?? null);

    for (let i = 0; i < plan.totalFrames; i++) {
      if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
      driver.renderFrame(i);
      await session.addCanvasFrame(driver.canvas, i);

      if (i % 4 === 0 || i === plan.totalFrames - 1) {
        const pct = 5 + ((i + 1) / plan.totalFrames) * 75;
        emit('rendering_frames', i + 1, pct, `Merender frame ${i + 1} / ${plan.totalFrames}...`);
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    let audioEncoded = false;
    if (wantAudio) {
      if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
      const audioCodecLabel = (caps.preferredAudioMuxCodec ?? 'aac').toUpperCase();
      emit('mixing_audio', plan.totalFrames, 83, 'Meracik musik latar & efek suara offline...');
      const musicUrl = config.includeMusic ? (config.musicUrl ?? await resolveDefaultMusicUrl()) : undefined;
      const audioBuffer = await renderOfflineAudioMix({
        durationSec: plan.durationSec,
        cues: driver.audioCues,
        musicUrl,
        musicVolume: 0.34,
        sampleRate: caps.preferredAudioSampleRate ?? 48_000,
      });
      if (audioBuffer) {
        emit('muxing', plan.totalFrames, 91, `Menggabungkan trek audio ${audioCodecLabel} ke MP4...`);
        await session.encodeAudioBuffer(audioBuffer);
        audioEncoded = true;
      }
    }

    if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
    emit('muxing', plan.totalFrames, 96, storageMode === 'stream' ? 'Menutup stream file MP4 di disk...' : 'Menyelesaikan file MP4...');
    const blob = await session.finalize();
    session = null;

    let actualSizeMb = 0;
    if (blob) {
      emit('downloading', plan.totalFrames, 99, `Mengunduh ${plan.fileName}...`);
      triggerBlobDownload(blob, plan.fileName);
      actualSizeMb = Math.round((blob.size / (1024 * 1024)) * 10) / 10;
    } else if (streamFile) {
      actualSizeMb = (await streamFile.getFileSizeMb()) || plan.estimatedSizeMb;
    }

    const audioSuffix = config.includeAudio
      ? audioEncoded
        ? ` · ${(caps.preferredAudioMuxCodec ?? 'aac').toUpperCase()}`
        : ' · tanpa audio'
      : '';
    const storageSuffix = storageMode === 'stream' ? ' · tersimpan di disk' : '';
    emit('done', plan.totalFrames, 100, `Selesai! ${plan.fileName} (${actualSizeMb} MB · ${videoCodecLabel}${audioSuffix}${storageSuffix}).`);
    return {
      fileName: plan.fileName,
      sizeMb: actualSizeMb,
      plan,
      mapId: driver.mapId,
      cueCount: driver.audioCues.length,
      storageMode,
      videoCodecLabel,
    };
  } catch (err) {
    if (session) {
      await session.abort();
    } else if (streamFile) {
      try { await streamFile.writable.abort(); } catch { /* noop */ }
    }
    throw err;
  } finally {
    driver?.dispose();
    if (wakeLock) {
      try { await wakeLock.release(); } catch { /* noop */ }
    }
  }
}
