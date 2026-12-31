import {
  buildBatchProjectConfig,
  type VClipBatchEntry,
} from '../../sim/vclip/batchAdapter.ts';
import type { VClipProjectConfig } from '../../sim/vclip/types.ts';
import type { VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import { triggerBlobDownload } from '../videoGen/muxer.ts';
import { decodeVClipAudioFile } from './audioDecoder.ts';
import { recordVClipExportFingerprint } from './fingerprintStore.ts';
import { exportVClipToMp4 } from './vclipExporter.ts';

export interface VClipBatchRunnerOptions {
  templateConfig: VClipProjectConfig;
  entries: readonly VClipBatchEntry[];
  fileMap: ReadonlyMap<string, File>;
  resolution: VideoGenResolution;
  fps: VideoGenFps;
  useDiskStream: boolean;
  signal: AbortSignal;
  onUpdateEntry: (pairId: string, patch: Partial<Omit<VClipBatchEntry, 'pair'>>) => void;
  onFingerprintRecorded?: () => void;
}

/**
 * Sequentially decodes, builds seeded configs, renders Full 16:9 / Shorts 9:16 MP4s,
 * records export fingerprints, and saves Proof-of-Play CSV per track.
 */
export async function runVClipBatchQueue(opts: VClipBatchRunnerOptions): Promise<void> {
  for (const entry of opts.entries) {
    if (opts.signal.aborted) {
      opts.onUpdateEntry(entry.pair.id, { status: 'cancelled' });
      continue;
    }
    const audioFile = opts.fileMap.get(entry.pair.audioName);
    if (!audioFile) {
      opts.onUpdateEntry(entry.pair.id, { status: 'failed', error: 'File audio tidak ditemukan.' });
      continue;
    }

    opts.onUpdateEntry(entry.pair.id, { status: 'active', progressPercent: 2, error: undefined });
    try {
      const decoded = await decodeVClipAudioFile(audioFile);
      let rawLyrics = '';
      if (entry.pair.lyricName) {
        const lf = opts.fileMap.get(entry.pair.lyricName);
        if (lf) rawLyrics = await lf.text();
      }
      const cfg = buildBatchProjectConfig(opts.templateConfig, entry.pair, rawLyrics, decoded.analysis);
      let impressionsAdded = 0;
      let deckCount = 0;
      let lastCsv = '';

      for (let i = 0; i < entry.pair.outputs.length; i++) {
        if (opts.signal.aborted) {
          opts.onUpdateEntry(entry.pair.id, { status: 'cancelled' });
          break;
        }
        const out = entry.pair.outputs[i];
        const res = await exportVClipToMp4(
          {
            config: cfg,
            audioBuffer: decoded.audioBuffer,
            aspect: out === 'chorus_9x16' ? '9:16' : '16:9',
            resolution: opts.resolution,
            fps: opts.fps,
            clipMode: out === 'chorus_9x16' ? 'chorus_shorts' : 'full',
            chorusStartSec: decoded.analysis.peakChorusStartSec,
            chorusEndSec: decoded.analysis.peakChorusEndSec,
            useDiskStream: opts.useDiskStream,
          },
          (p) => {
            const share = Math.round(((i + p.percent / 100) / entry.pair.outputs.length) * 100);
            opts.onUpdateEntry(entry.pair.id, { progressPercent: Math.max(5, Math.min(99, share)) });
          },
          opts.signal,
        );
        if (res.cancelled) {
          opts.onUpdateEntry(entry.pair.id, { status: 'cancelled' });
          break;
        }
        impressionsAdded += res.impressionsAdded;
        deckCount += res.sponsorDeck.length;
        if (res.proofCsv) lastCsv = res.proofCsv;
      }

      if (opts.signal.aborted) continue;
      if (lastCsv) {
        triggerBlobDownload(
          new Blob([lastCsv], { type: 'text/csv;charset=utf-8' }),
          `vclip-proof-${entry.pair.baseName.replace(/\s+/g, '-')}.csv`,
        );
      }
      recordVClipExportFingerprint(cfg);
      opts.onFingerprintRecorded?.();
      if (decoded.isBlobUrl) URL.revokeObjectURL(decoded.objectUrl);
      opts.onUpdateEntry(entry.pair.id, { status: 'done', progressPercent: 100, impressionsAdded, deckCount });
    } catch (err) {
      opts.onUpdateEntry(entry.pair.id, {
        status: 'failed',
        error: err instanceof Error ? err.message : 'Gagal render batch.',
      });
    }
  }
}
