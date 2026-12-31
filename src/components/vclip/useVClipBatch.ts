import { useRef, useState } from 'react';
import {
  classifyVClipBatchFile,
  createVClipBatchEntries,
  pairVClipBatchFiles,
  updateVClipBatchEntry,
  type VClipBatchEntry,
  type VClipBatchOutputPreset,
  type VClipProjectConfig,
} from '../../sim/vclip/index.ts';
import type { VideoGenFps, VideoGenResolution } from '../../sim/videoGen/index.ts';
import { runVClipBatchQueue } from '../../engine/vclip/index.ts';

interface UseVClipBatchOpts {
  config: VClipProjectConfig;
  resolution: VideoGenResolution;
  fps: VideoGenFps;
  useDiskStream: boolean;
  onFingerprintRecorded: () => void;
}

export function useVClipBatch(opts: UseVClipBatchOpts) {
  const [entries, setEntries] = useState<VClipBatchEntry[]>([]);
  const [outputPreset, setOutputPreset] = useState<VClipBatchOutputPreset>('both');
  const [running, setRunning] = useState(false);
  const fileMapRef = useRef<Map<string, File>>(new Map());
  const abortRef = useRef<AbortController | null>(null);

  const rebuildPairs = (preset: VClipBatchOutputPreset) => {
    const refs = Array.from(fileMapRef.current.keys())
      .map((name) => {
        const kind = classifyVClipBatchFile(name);
        return kind ? { name, kind } : null;
      })
      .filter((x): x is { name: string; kind: 'audio' | 'lyric' } => x !== null);
    setEntries(createVClipBatchEntries(pairVClipBatchFiles(refs, preset)));
  };

  const addFiles = (files: FileList) => {
    for (const f of Array.from(files)) {
      if (classifyVClipBatchFile(f.name)) fileMapRef.current.set(f.name, f);
    }
    rebuildPairs(outputPreset);
  };

  const changeOutputPreset = (preset: VClipBatchOutputPreset) => {
    setOutputPreset(preset);
    if (!running && fileMapRef.current.size > 0) rebuildPairs(preset);
  };

  const clearBatch = () => {
    if (running) return;
    fileMapRef.current.clear();
    setEntries([]);
  };

  const cancelBatch = () => abortRef.current?.abort();

  const startBatch = async () => {
    if (running || entries.length === 0) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setRunning(true);
    try {
      await runVClipBatchQueue({
        templateConfig: opts.config,
        entries,
        fileMap: fileMapRef.current,
        resolution: opts.resolution,
        fps: opts.fps,
        useDiskStream: opts.useDiskStream,
        signal: ctrl.signal,
        onUpdateEntry: (pairId, patch) => setEntries((prev) => updateVClipBatchEntry(prev, pairId, patch)),
        onFingerprintRecorded: opts.onFingerprintRecorded,
      });
    } finally {
      setRunning(false);
      abortRef.current = null;
    }
  };

  return {
    entries,
    outputPreset,
    running,
    addFiles,
    changeOutputPreset,
    startBatch,
    cancelBatch,
    clearBatch,
  };
}
