import { useCallback, useEffect, useState } from 'react';
import {
  fetchFolderMusicTracks,
  mergeFolderAndUploadedTracks,
} from '../../sim/musicLibrary.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { MusicTrackItem } from '../../sim/types.ts';

interface UseMusicRescanParams {
  audioEngine: StudioAudioEngine;
  setMusicTracks: React.Dispatch<React.SetStateAction<MusicTrackItem[]>>;
  setActiveTrackIdx: React.Dispatch<React.SetStateAction<number>>;
  showToast: (msg: string, durationMs?: number) => void;
}

export function useMusicRescan({
  audioEngine,
  setMusicTracks,
  setActiveTrackIdx,
  showToast,
}: UseMusicRescanParams) {
  const [rescanningMusic, setRescanningMusic] = useState(false);
  const [sfxStats, setSfxStats] = useState<{ totalFiles: number; folderCount: number }>({
    totalFiles: 0,
    folderCount: 0,
  });
  const [rescanningSfx, setRescanningSfx] = useState(false);

  const handleRescanMusicFolder = useCallback(async (silent = false) => {
    setRescanningMusic(true);
    try {
      const folderTracks = await fetchFolderMusicTracks();
      setMusicTracks((prev) => {
        const merged = mergeFolderAndUploadedTracks(folderTracks, prev);
        setActiveTrackIdx((cur) => (merged.length === 0 ? -1 : cur < 0 || cur >= merged.length ? 0 : cur));
        return merged;
      });
      if (!silent) {
        showToast(
          folderTracks.length > 0
            ? `Terdeteksi ${folderTracks.length} lagu di folder public/music/.`
            : 'Folder public/music/ masih kosong. Taruh file .mp3/.wav/.ogg/.m4a lalu Scan Ulang.',
        );
      }
    } finally {
      setRescanningMusic(false);
    }
  }, [setMusicTracks, setActiveTrackIdx, showToast]);

  const handleRescanSfxFolder = useCallback(async () => {
    setRescanningSfx(true);
    try {
      const stats = await audioEngine.rescanSfxFolders();
      setSfxStats(stats);
      showToast(
        stats.totalFiles > 0
          ? `Terdeteksi ${stats.totalFiles} audio SFX di ${stats.folderCount} folder public/sfx/.`
          : 'Folder public/sfx/ belum berisi file audio.',
      );
    } finally {
      setRescanningSfx(false);
    }
  }, [audioEngine, showToast]);

  useEffect(() => {
    void handleRescanMusicFolder(true);
    fetch('/sfx/manifest.json', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((raw) => {
        if (!raw || typeof raw !== 'object') return;
        const obj = raw as { totalFiles?: unknown; folders?: Record<string, unknown> };
        const folders = obj.folders && typeof obj.folders === 'object' ? obj.folders : null;
        if (!folders) return;
        const folderCount = Object.values(folders).filter((v) => Array.isArray(v) && v.length > 0).length;
        const totalFiles =
          typeof obj.totalFiles === 'number'
            ? obj.totalFiles
            : Object.values(folders).reduce<number>((sum, v) => sum + (Array.isArray(v) ? v.length : 0), 0);
        setSfxStats({ totalFiles, folderCount });
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { rescanningMusic, sfxStats, rescanningSfx, handleRescanMusicFolder, handleRescanSfxFolder };
}
