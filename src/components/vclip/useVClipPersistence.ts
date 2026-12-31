import { useEffect, useRef, useState } from 'react';
import {
  clearVClipProject,
  decodeVClipAudioFile,
  loadVClipProject,
  saveVClipProject,
  type DecodedVClipAudio,
} from '../../engine/vclip/index.ts';
import type { VClipProjectConfig } from '../../sim/vclip/index.ts';

interface UseVClipPersistenceOpts {
  config: VClipProjectConfig;
  rawLyrics: string;
  decodedAudio: DecodedVClipAudio | null;
  onRestore: (cfg: VClipProjectConfig, lyrics: string, audio: DecodedVClipAudio | null) => void;
}

/**
 * Automatically restores the active VClip project (config, storyboard, lyrics,
 * and uploaded audio blob) from IndexedDB on mount and debounces saves on edits.
 */
export function useVClipPersistence({ config, rawLyrics, decodedAudio, onRestore }: UseVClipPersistenceOpts) {
  const [hydrated, setHydrated] = useState(false);
  const [savedLabel, setSavedLabel] = useState('');
  const audioBlobRef = useRef<Blob | null>(null);
  const trackNameRef = useRef('');
  const restoredRef = useRef(false);

  const setUploadedAudioBlob = (blob: Blob | null, name: string) => {
    audioBlobRef.current = blob;
    trackNameRef.current = name;
  };

  useEffect(() => {
    if (restoredRef.current) return;
    restoredRef.current = true;
    let alive = true;
    void loadVClipProject().then(async (rec) => {
      if (!alive || !rec) {
        if (alive) setHydrated(true);
        return;
      }
      let restoredAudio: DecodedVClipAudio | null = null;
      if (rec.audioBlob && rec.trackName) {
        try {
          const f = new File([rec.audioBlob], rec.trackName, { type: rec.audioBlob.type || 'audio/mpeg' });
          restoredAudio = await decodeVClipAudioFile(f);
          audioBlobRef.current = rec.audioBlob;
          trackNameRef.current = rec.trackName;
        } catch {
          restoredAudio = null;
        }
      }
      if (!alive) return;
      onRestore(rec.config, rec.rawLyrics, restoredAudio);
      setSavedLabel('Tersimpan lokal');
      setHydrated(true);
    });
    return () => { alive = false; };
  }, [onRestore]);

  useEffect(() => {
    if (!hydrated) return;
    const timer = window.setTimeout(() => {
      void saveVClipProject({
        config,
        rawLyrics,
        trackName: decodedAudio?.name || trackNameRef.current,
        audioBlob: audioBlobRef.current,
      }).then((ok) => {
        if (ok) setSavedLabel('Tersimpan lokal');
      });
    }, 850);
    return () => window.clearTimeout(timer);
  }, [hydrated, config, rawLyrics, decodedAudio]);

  const resetSavedProject = async () => {
    audioBlobRef.current = null;
    trackNameRef.current = '';
    await clearVClipProject();
    setSavedLabel('');
  };

  return { hydrated, savedLabel, setUploadedAudioBlob, resetSavedProject };
}
