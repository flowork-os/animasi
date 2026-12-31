import { useCallback, useRef, useState } from 'react';
import {
  openBatchOutputDirectory,
  openDirectoryMp4WritableStream,
  openSingleMp4WritableStream,
  runOfflineVideoGen,
  supportsDirectoryStreaming,
  supportsFileSystemStreaming,
  type OpenedStreamFile,
} from '../../engine/videoGen/index.ts';
import {
  buildVideoGenPlan,
  createBatchQueueEntries,
  markRemainingBatchCancelled,
  summarizeBatchQueue,
  updateBatchQueueEntry,
  type SeriesJobItem,
  type VideoGenConfig,
  type VideoGenProgress,
} from '../../sim/videoGen/index.ts';

const IDLE_PROGRESS: VideoGenProgress = {
  phase: 'idle',
  frame: 0,
  totalFrames: 0,
  elapsedSec: 0,
  etaSec: 0,
  percent: 0,
  message: '',
};

export function useVideoGenController(showToast: (msg: string, durationMs?: number) => void) {
  const [open, setOpen] = useState(false);
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState<VideoGenProgress>(IDLE_PROGRESS);
  const abortRef = useRef<AbortController | null>(null);

  const start = useCallback(async (cfg: VideoGenConfig) => {
    if (running) return;
    const plan = buildVideoGenPlan(cfg);

    // Prompt user before closing modal so browser preserves user gesture for showSaveFilePicker.
    let streamFile: OpenedStreamFile | null = null;
    if (cfg.streamToDisk && supportsFileSystemStreaming()) {
      const pick = await openSingleMp4WritableStream(plan.fileName);
      if (pick.cancelled) {
        showToast('Penyimpanan stream dibatalkan.', 2600);
        return;
      }
      streamFile = pick.result;
    }

    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setOpen(false);
    setRunning(true);
    setProgress({
      phase: 'preparing',
      frame: 0,
      totalFrames: plan.totalFrames,
      elapsedSec: 0,
      etaSec: 0,
      percent: 1,
      message: streamFile
        ? 'Memulai streaming MP4 langsung ke disk...'
        : 'Memulai generator video offline...',
      storageMode: streamFile ? 'stream' : 'memory',
    });

    try {
      const res = await runOfflineVideoGen(cfg, (p) => setProgress(p), ctrl.signal, { streamFile });
      const locNote = res.storageMode === 'stream' ? 'tersimpan ke disk' : 'diunduh';
      showToast(`Video ${res.fileName} (${res.sizeMb} MB · ${res.videoCodecLabel}) berhasil ${locNote}!`, 4800);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      if (isAbort) {
        setProgress((prev) => ({
          ...prev,
          phase: 'cancelled',
          message: 'Generate video dibatalkan.',
        }));
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal membuat video MP4.';
        setProgress((prev) => ({
          ...prev,
          phase: 'error',
          message: msg,
        }));
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }, [running, showToast]);

  const startBatch = useCallback(async (jobs: SeriesJobItem[]) => {
    if (running || jobs.length === 0) return;

    const wantStream = jobs.some((j) => j.config.streamToDisk);
    let dirHandle: FileSystemDirectoryHandle | null = null;
    if (wantStream && supportsDirectoryStreaming()) {
      const pick = await openBatchOutputDirectory();
      if (pick.cancelled) {
        showToast('Pemilihan folder batch dibatalkan.', 2600);
        return;
      }
      dirHandle = pick.dirHandle;
    }

    let queue = createBatchQueueEntries(jobs);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setOpen(false);
    setRunning(true);

    try {
      for (let i = 0; i < queue.length; i++) {
        if (ctrl.signal.aborted) throw new DOMException('Batch dibatalkan pengguna.', 'AbortError');
        const entry = queue[i];
        const job = entry.job;
        const jobPlan = buildVideoGenPlan(job.config);
        queue = updateBatchQueueEntry(queue, job.id, { status: 'active' });

        let streamFile: OpenedStreamFile | null = null;
        if (dirHandle) {
          streamFile = await openDirectoryMp4WritableStream(dirHandle, jobPlan.fileName);
        }

        const storageMode: 'stream' | 'memory' = streamFile ? 'stream' : 'memory';
        setProgress({
          phase: 'preparing',
          frame: 0,
          totalFrames: jobPlan.totalFrames,
          elapsedSec: 0,
          etaSec: 0,
          percent: 1,
          message: `Menyiapkan ${job.title}...`,
          storageMode,
          batchIndex: job.index,
          batchTotal: queue.length,
          batchTitle: job.title,
          batchCompleted: summarizeBatchQueue(queue).done,
          batchFailed: summarizeBatchQueue(queue).failed,
        });

        try {
          const res = await runOfflineVideoGen(
            job.config,
            (p) => {
              const s = summarizeBatchQueue(queue);
              setProgress({
                ...p,
                storageMode,
                batchIndex: job.index,
                batchTotal: queue.length,
                batchTitle: job.title,
                batchCompleted: s.done,
                batchFailed: s.failed,
              });
            },
            ctrl.signal,
            { streamFile },
          );
          queue = updateBatchQueueEntry(queue, job.id, {
            status: 'done',
            sizeMb: res.sizeMb,
            storageMode: res.storageMode,
          });
        } catch (epErr) {
          const isAbort = epErr instanceof DOMException && epErr.name === 'AbortError';
          if (isAbort) throw epErr;
          const errMsg = epErr instanceof Error ? epErr.message : 'Gagal render episode.';
          queue = updateBatchQueueEntry(queue, job.id, { status: 'failed', error: errMsg });
        }
      }

      const finalSummary = summarizeBatchQueue(queue);
      const locNote = dirHandle ? 'disimpan langsung ke folder' : 'diunduh';
      const failNote = finalSummary.failed > 0 ? ` · ${finalSummary.failed} gagal` : '';
      setProgress((prev) => ({
        ...prev,
        phase: finalSummary.done > 0 ? 'done' : 'error',
        percent: 100,
        storageMode: dirHandle ? 'stream' : 'memory',
        batchIndex: queue.length,
        batchTotal: queue.length,
        batchCompleted: finalSummary.done,
        batchFailed: finalSummary.failed,
        message: `Batch selesai! ${finalSummary.done}/${queue.length} MP4 (${finalSummary.totalSizeMb} MB) ${locNote}${failNote}.`,
      }));
      showToast(`Batch selesai! ${finalSummary.done}/${queue.length} video MP4 ${locNote}.`, 5200);
    } catch (err) {
      const isAbort = err instanceof DOMException && err.name === 'AbortError';
      queue = markRemainingBatchCancelled(queue);
      const s = summarizeBatchQueue(queue);
      if (isAbort) {
        setProgress((prev) => ({
          ...prev,
          phase: 'cancelled',
          batchCompleted: s.done,
          batchFailed: s.failed,
          message: `Batch dibatalkan (${s.done}/${queue.length} selesai).`,
        }));
      } else {
        const msg = err instanceof Error ? err.message : 'Gagal menjalankan batch video MP4.';
        setProgress((prev) => ({
          ...prev,
          phase: 'error',
          batchCompleted: s.done,
          batchFailed: s.failed,
          message: `${msg} (${s.done}/${queue.length} selesai)`,
        }));
      }
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  }, [running, showToast]);

  const cancel = useCallback(() => {
    abortRef.current?.abort();
  }, []);

  const dismiss = useCallback(() => {
    if (!running) setProgress(IDLE_PROGRESS);
  }, [running]);

  return {
    open,
    setOpen,
    running,
    progress,
    start,
    startBatch,
    cancel,
    dismiss,
  };
}
