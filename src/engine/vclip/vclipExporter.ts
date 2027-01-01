import {
  createProofOfPlayStore,
  exportProofOfPlayCsv,
  loadProofOfPlayEntries,
  recordVisibilitySample,
  saveProofOfPlayEntries,
} from '../../sim/adProofOfPlay.ts';
import {
  evaluateDirectorFrame,
  evaluateVClipFrameState,
  getVClipVisualFilterCss,
  pickBestSponsorDeckCandidates,
  type SponsorFrameCandidate,
  type VClipProjectConfig,
} from '../../sim/vclip/index.ts';
import {
  buildVideoGenPlan,
  type VideoGenAspect,
  type VideoGenFps,
  type VideoGenResolution,
} from '../../sim/videoGen/index.ts';
import { loadAdBillboardsConfig } from '../adMediaStore.ts';
import { detectVideoGenCapabilities } from '../videoGen/capabilities.ts';
import { resolveMuxCodecLabel } from '../videoGen/codecCandidates.ts';
import { createMp4EncoderSession, triggerBlobDownload } from '../videoGen/muxer.ts';
import { openSingleMp4WritableStream } from '../videoGen/streamTarget.ts';
import { sliceAudioBuffer } from './audioDecoder.ts';
import { drawVClipOverlay } from './vclipOverlay.ts';
import { createVClipStage } from './vclipStage.ts';

export interface VClipSponsorDeckFrame {
  timeSec: number;
  surfaceId: string;
  campaignId: string;
  label: string;
  coverageRatio: number;
  dataUrl: string;
}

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
  proofCsv: string;
  sponsorDeck: VClipSponsorDeckFrame[];
  impressionsAdded: number;
}

function captureDeckSnapshot(source: HTMLCanvasElement, maxWidth = 640): string {
  const scale = Math.min(1, maxWidth / Math.max(1, source.width));
  const w = Math.max(2, Math.round(source.width * scale));
  const h = Math.max(2, Math.round(source.height * scale));
  const snap = document.createElement('canvas');
  snap.width = w;
  snap.height = h;
  const ctx = snap.getContext('2d');
  if (!ctx) return '';
  ctx.drawImage(source, 0, 0, w, h);
  return snap.toDataURL('image/png');
}

/**
 * Exports a full 16:9 Music Video (720p-8K) OR an Auto-Clip Chorus 9:16 Short
 * via VG-5 WebCodecs + mp4-muxer, while tracking MRC Proof-of-Play under mode 'vclip'
 * and capturing up to 3 best-frame Sponsor Deck PNG snapshots.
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
    mode: 'vclip',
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
    outputName: `vclip-${req.config.title || 'mv'}-${req.aspect === '9:16' ? 'shorts-9x16' : req.aspect === '21:9' ? `${req.resolution}-21x9` : `${req.resolution}-16x9`}.mp4`,
  });

  const caps = await detectVideoGenCapabilities(plan.width, plan.height, plan.fps);
  if (!caps.supported) throw new Error(caps.reason || 'Browser ini belum mendukung encoding WebCodecs MP4.');
  const codecLabel = resolveMuxCodecLabel(caps.preferredVideoMuxCodec);

  let streamHandle: Awaited<ReturnType<typeof openSingleMp4WritableStream>>['result'] = null;
  if (req.useDiskStream && caps.supportsFileStream) {
    const opened = await openSingleMp4WritableStream(plan.fileName);
    if (opened.cancelled) {
      return { fileName: plan.fileName, storageMode: 'stream', codecLabel, cancelled: true, proofCsv: '', sponsorDeck: [], impressionsAdded: 0 };
    }
    streamHandle = opened.result;
  }

  const glCanvas = document.createElement('canvas'); glCanvas.width = plan.width; glCanvas.height = plan.height;
  const outCanvas = document.createElement('canvas'); outCanvas.width = plan.width; outCanvas.height = plan.height;
  const outCtx = outCanvas.getContext('2d');
  if (!outCtx) throw new Error('Canvas 2D context tidak tersedia untuk komposisi video.');
  const ovCanvas = document.createElement('canvas'); ovCanvas.width = plan.width; ovCanvas.height = plan.height;
  const ovCtx = ovCanvas.getContext('2d');
  if (!ovCtx) throw new Error('Canvas overlay context tidak tersedia.');

  const stage = createVClipStage(glCanvas, plan.width, plan.height, true);
  stage.setAdConfig(loadAdBillboardsConfig());
  const session = createMp4EncoderSession(plan, caps, Boolean(req.audioBuffer), streamHandle?.writable ?? null);

  const proofStore = createProofOfPlayStore(loadProofOfPlayEntries());
  const rawDeckCandidates: (SponsorFrameCandidate & { dataUrl: string })[] = [];
  let impressionsAdded = 0;
  let lastSnapTimeSec = -10;
  const dtSec = 1 / plan.fps;

  try {
    if (req.audioBuffer) {
      const sliced = req.clipMode === 'chorus_shorts' ? sliceAudioBuffer(req.audioBuffer, startSec, endSec) : req.audioBuffer;
      await session.encodeAudioBuffer(sliced);
    }

    for (let f = 0; f < plan.totalFrames; f++) {
      if (signal.aborted) {
        await session.abort();
        return { fileName: plan.fileName, storageMode: session.storageMode, codecLabel, cancelled: true, proofCsv: '', sponsorDeck: [], impressionsAdded };
      }

      const tSec = startSec + f / plan.fps;
      const frameState = evaluateVClipFrameState(req.config, tSec);
      const dirState = evaluateDirectorFrame(req.config, frameState);
      stage.renderAt(req.config, frameState);
      drawVClipOverlay(ovCtx, plan.width, plan.height, req.config, frameState, stage.getActiveSponsorInfo());

      outCtx.filter = getVClipVisualFilterCss(dirState.visualStyle, frameState.segment.colorGrade);
      outCtx.drawImage(glCanvas, 0, 0, plan.width, plan.height);
      outCtx.filter = 'none';
      outCtx.drawImage(ovCanvas, 0, 0, plan.width, plan.height);

      // Record MRC Proof-of-Play for all visible diegetic ad surfaces under mode 'vclip'
      const samples = stage.getAdSamples();
      let bestSample = null;
      for (const s of samples) {
        if (recordVisibilitySample(proofStore, {
          instanceId: s.instanceId, campaignId: s.campaignId, label: s.label,
          mode: 'vclip', mapId: frameState.segment.mapId, coverageRatio: s.coverageRatio, dtSec,
        })) impressionsAdded += 1;
        if (!bestSample || s.coverageRatio > bestSample.coverageRatio) bestSample = s;
      }

      // Sample Sponsor Deck PNG candidates at high MRC coverage (spaced >= 2.2s, capped to keep RAM flat)
      if (bestSample && bestSample.coverageRatio >= 0.5 && tSec - lastSnapTimeSec >= 2.2 && rawDeckCandidates.length < 18) {
        const dataUrl = captureDeckSnapshot(outCanvas, 640);
        if (dataUrl) {
          lastSnapTimeSec = tSec;
          rawDeckCandidates.push({
            timeSec: Number(tSec.toFixed(1)),
            coverageRatio: Number(bestSample.coverageRatio.toFixed(3)),
            surfaceId: bestSample.surfaceId,
            campaignId: bestSample.campaignId,
            label: bestSample.label,
            dataUrl,
          });
        }
      }

      await session.addCanvasFrame(outCanvas, f);

      if (f % 3 === 0 || f === plan.totalFrames - 1) {
        onProgress({ frame: f + 1, totalFrames: plan.totalFrames, percent: Math.round(((f + 1) / plan.totalFrames) * 100), storageMode: session.storageMode, codecLabel });
        await new Promise((r) => setTimeout(r, 0));
      }
    }

    const blob = await session.finalize();
    if (blob) triggerBlobDownload(blob, plan.fileName);
    saveProofOfPlayEntries(proofStore.entries);
    const proofCsv = exportProofOfPlayCsv(proofStore.entries);
    const sponsorDeck = pickBestSponsorDeckCandidates(rawDeckCandidates, 3, 3.0);
    return { fileName: plan.fileName, storageMode: session.storageMode, codecLabel, cancelled: false, proofCsv, sponsorDeck, impressionsAdded };
  } catch (err) {
    await session.abort();
    throw err;
  } finally {
    stage.dispose();
  }
}
