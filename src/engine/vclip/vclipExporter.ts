import { evaluateVClipFrameState, type VClipProjectConfig } from '../../sim/vclip/index.ts';
import {
  buildVideoGenPlan,
  type VideoGenAspect,
  type VideoGenFps,
  type VideoGenResolution,
} from '../../sim/videoGen/index.ts';
import { detectVideoGenCapabilities } from '../videoGen/capabilities.ts';
import { resolveMuxCodecLabel } from '../videoGen/codecCandidates.ts';
import { createMp4EncoderSession, triggerBlobDownload } from '../videoGen/muxer.ts';
import { openSingleMp4WritableStream } from '../videoGen/streamTarget.ts';
import { sliceAudioBuffer } from './audioDecoder.ts';
import { drawVClipOverlay } from './vclipOverlay.ts';
import { createVClipStage } from './vclipStage.ts';

export interface VClipExportRequest {
  config: VClipProjectConfig;
  audioBuffer: AudioBuffer | null;
  aspect: VideoGenAspect;
  resolution: VideoGenResolution;
  fps: VideoGenFps;
  clipMode: 'full' | 'chorus_shorts';
  chorusStartSec: number;
  chorusEndSec: number;
  useDiskStream: boolean;
}

export interface VClipExportProgress {
  frame: number;
  totalFrames: number;
  percent: number;
  storageMode: 'stream' | 'memory';
  codecLabel: string;
}

export interface VClipExportResult {
  fileName: string;
  storageMode: 'stream' | 'memory';
  codecLabel: string;
  cancelled: boolean;
}

/**
 * Exports a full 16:9 Music Video (720p-8K) OR an Auto-Clip Chorus 9:16 Short
 * by rendering VClip Three.js + Canvas 2D overlay offscreen and muxing the real AudioBuffer
 * through the existing VG-5 WebCodecs + mp4-muxer disk-streaming pipeline.
 */
export async function exportVClipToMp4(
  req: VClipExportRequest,
  onProgress: (p: VClipExportProgress) => void,
  signal: AbortSignal,
): Promise<VClipExportResult> {
  const startSec = req.clipMode === 'chorus_shorts' ? req.chorusStartSec : 0;
  const endSec = req.clipMode === 'chorus_shorts' ? req.chorusEndSec : req.config.durationSec;
  const durationSec = Math.max(5, Math.round(endSec - startSec));

  const plan = buildVideoGenPlan({
    mode: 'track',
    lang: 'id',
    aspect: req.aspect,
    resolution: req.resolution,
    fps: req.fps,
    durationSec,
    mapId: req.config.segments[0]?.mapId ?? 'lembah_sakura',
    actorId: req.config.cast,
    seed: 101,
    includeAudio: Boolean(req.audioBuffer),
    includeMusic: Boolean(req.audioBuffer),
    streamToDisk: req.useDiskStream,
    outputName: `vclip-${req.config.title || 'mv'}-${req.clipMode === 'chorus_shorts' ? 'shorts-9x16' : `${req.resolution}-16x9`}.mp4`,
  });

  const caps = await detectVideoGenCapabilities(plan.width, plan.height, plan.fps);
  if (!caps.supported) {
    throw new Error(caps.reason || 'Browser ini belum mendukung encoding WebCodecs MP4.');
  }
  const codecLabel = resolveMuxCodecLabel(caps.preferredVideoMuxCodec);

  let streamHandle: Awaited<ReturnType<typeof openSingleMp4WritableStream>>['result'] = null;
  if (req.useDiskStream && caps.supportsFileStream) {
    const opened = await openSingleMp4WritableStream(plan.fileName);
    if (opened.cancelled) {
      return { fileName: plan.fileName, storageMode: 'stream', codecLabel, cancelled: true };
    }
    streamHandle = opened.result;
  }

  const glCanvas = document.createElement('canvas');
  glCanvas.width = plan.width;
  glCanvas.height = plan.height;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = plan.width;
  outCanvas.height = plan.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Canvas 2D context tidak tersedia untuk komposisi video.');

  const ovCanvas = document.createElement('canvas');
  ovCanvas.width = plan.width;
  ovCanvas.height = plan.height;
  const ovCtx = ovCanvas.getContext('2d');
  if (!ovCtx) throw new Error('Canvas overlay context tidak tersedia.');

  const stage = createVClipStage(glCanvas, plan.width, plan.height, true);
  const session = createMp4EncoderSession(
    plan,
    caps,
    Boolean(req.audioBuffer),
    streamHandle?.writable ?? null,
  );

  try {
    if (req.audioBuffer) {
      const sliced = req.clipMode === 'chorus_shorts'
        ? sliceAudioBuffer(req.audioBuffer, startSec, endSec)
        : req.audioBuffer;
      await session.encodeAudioBuffer(sliced);
    }

    for (let f = 0; f < plan.totalFrames; f++) {
      if (signal.aborted) {
        await session.abort();
        return { fileName: plan.fileName, storageMode: session.storageMode, codecLabel, cancelled: true };
      }

      const tSec = startSec + f / plan.fps;
      const frameState = evaluateVClipFrameState(req.config, tSec);
      stage.renderAt(req.config, frameState);
      drawVClipOverlay(ovCtx, plan.width, plan.height, req.config, frameState);

      outCtx.drawImage(glCanvas, 0, 0, plan.width, plan.height);
      outCtx.drawImage(ovCanvas, 0, 0, plan.width, plan.height);

      await session.addCanvasFrame(outCanvas, f);

      if (f % 3 === 0 || f === plan.totalFrames - 1) {
        onProgress({
          frame: f + 1,
          totalFrames: plan.totalFrames,
          percent: Math.round(((f + 1) / plan.totalFrames) * 100),
          storageMode: session.storageMode,
          codecLabel,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const blob = await session.finalize();
    if (blob) {
      triggerBlobDownload(blob, plan.fileName);
    }
    return { fileName: plan.fileName, storageMode: session.storageMode, codecLabel, cancelled: false };
  } catch (err) {
    await session.abort();
    throw err;
  } finally {
    stage.dispose();
  }
}
