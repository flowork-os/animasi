import { useCallback, useRef, useState } from 'react';
import { runOfflineVideoGen } from '../../engine/videoGen/index.ts';
import type { VideoGenConfig, VideoGenProgress } from '../../sim/videoGen/index.ts';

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
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setOpen(false);
    setRunning(true);
    setProgress({
      phase: 'preparing',
      frame: 0,
      totalFrames: Math.round(cfg.durationSec) * cfg.fps,
      elapsedSec: 0,
      etaSec: 0,
      percent: 1,
      message: 'Memulai generator video offline...',
    });

    try {
      const res = await runOfflineVideoGen(cfg, (p) => setProgress(p), ctrl.signal);
      showToast(`Video ${res.fileName} (${res.sizeMb} MB) berhasil diunduh!`, 4500);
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
    cancel,
    dismiss,
  };
}
