import {
  buildVideoGenPlan,
  computeEtaSec,
  type VideoGenConfig,
  type VideoGenPlan,
  type VideoGenProgress,
} from '../../sim/videoGen/index.ts';
import { detectVideoGenCapabilities } from './capabilities.ts';
import { createOfflineFrameDriver } from './frameDriver.ts';
import { createMp4EncoderSession, triggerBlobDownload } from './muxer.ts';
import { renderOfflineAudioMix } from './offlineAudioMixer.ts';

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
}

/**
 * Full client-side MP4 generator pipeline (Cloudflare Pages friendly, zero server needed):
 * capabilities -> fixed-step WebGL frames -> OfflineAudioContext mix -> WebCodecs H.264/AAC -> auto-download.
 */
export async function runOfflineVideoGen(
  config: VideoGenConfig,
  onProgress: (p: VideoGenProgress) => void,
  signal: AbortSignal,
): Promise<VideoGenRunResult> {
  const plan = buildVideoGenPlan(config);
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
    });
  };

  emit('preparing', 0, 1, 'Memeriksa dukungan WebCodecs browser...');
  const caps = await detectVideoGenCapabilities(plan.width, plan.height, plan.fps);
  if (!caps.supported) {
    throw new Error(caps.reason ?? 'Browser belum mendukung export MP4 offline.');
  }

  const wakeLock = await acquireWakeLock();
  let driver: ReturnType<typeof createOfflineFrameDriver> | null = null;
  let session: ReturnType<typeof createMp4EncoderSession> | null = null;

  try {
    if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
    emit('preparing', 0, 3, `Menyiapkan dunia 3D ${plan.width}×${plan.height} (${plan.fps} fps)...`);

    driver = createOfflineFrameDriver(config, plan);
    const wantAudio = config.includeAudio && caps.hasAudioEncoder && caps.hasOfflineAudio;
    session = createMp4EncoderSession(plan, caps, wantAudio);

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
      const codecLabel = (caps.preferredAudioMuxCodec ?? 'aac').toUpperCase();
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
        emit('muxing', plan.totalFrames, 91, `Menggabungkan trek audio ${codecLabel} ke MP4...`);
        await session.encodeAudioBuffer(audioBuffer);
        audioEncoded = true;
      }
    }

    if (signal.aborted) throw new DOMException('Dibatalkan pengguna.', 'AbortError');
    emit('muxing', plan.totalFrames, 96, 'Menyelesaikan file MP4...');
    const blob = await session.finalize();
    session = null;

    emit('downloading', plan.totalFrames, 99, `Mengunduh ${plan.fileName}...`);
    triggerBlobDownload(blob, plan.fileName);

    const actualSizeMb = Math.round((blob.size / (1024 * 1024)) * 10) / 10;
    const audioSuffix = config.includeAudio
      ? audioEncoded
        ? ` (Audio ${(caps.preferredAudioMuxCodec ?? 'aac').toUpperCase()})`
        : ' (tanpa audio — encoder tidak tersedia)'
      : '';
    emit('done', plan.totalFrames, 100, `Selesai! ${plan.fileName} (${actualSizeMb} MB)${audioSuffix}.`);
    return {
      fileName: plan.fileName,
      sizeMb: actualSizeMb,
      plan,
      mapId: driver.mapId,
      cueCount: driver.audioCues.length,
    };
  } catch (err) {
    if (session) session.abort();
    throw err;
  } finally {
    driver?.dispose();
    if (wakeLock) {
      try { await wakeLock.release(); } catch { /* noop */ }
    }
  }
}
