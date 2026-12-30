import { useCallback, useEffect, useRef, useState, type Dispatch, type MutableRefObject, type SetStateAction } from 'react';
import { resolveIndexAfterTrackRemoval, shouldAutoLoopSingleTrack } from '../../sim/musicLibrary.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { AudioSettings, MusicTrackItem } from '../../sim/types.ts';
import { useMusicRescan } from './useMusicRescan.ts';

interface UseMusicControllerParams {
  audioEngine: StudioAudioEngine;
  audioSettings: AudioSettings;
  battleActive: boolean;
  isRecordingVideo: boolean;
  directorRecording: boolean;
  showToast: (msg: string, durationMs?: number) => void;
  setMusicElKey: Dispatch<SetStateAction<number>>;
  musicAudioRef: MutableRefObject<HTMLAudioElement | null>;
  musicResumeTimeRef: MutableRefObject<number>;
}

export function useMusicController({
  audioEngine, audioSettings, battleActive, isRecordingVideo, directorRecording,
  showToast, setMusicElKey, musicAudioRef, musicResumeTimeRef,
}: UseMusicControllerParams) {
  const [musicTracks, setMusicTracks] = useState<MusicTrackItem[]>([]);
  const [activeTrackIdx, setActiveTrackIdx] = useState<number>(-1);
  const [musicPlaying, setMusicPlaying] = useState(false);

  const rescan = useMusicRescan({ audioEngine, setMusicTracks, setActiveTrackIdx, showToast });
  const musicPlayingRef = useRef(false); musicPlayingRef.current = musicPlaying;
  const userPausedMusicRef = useRef(false);
  const lastStartedTrackUrlRef = useRef<string | null>(null);
  const musicFilesRef = useRef<Map<string, File>>(new Map());
  const usingBufferMusicRef = useRef(false);
  const handleNextTrackRef = useRef<() => void>(() => {});
  const musicLoopSingleRef = useRef(false);
  musicLoopSingleRef.current = shouldAutoLoopSingleTrack(musicTracks.length, audioSettings.loopMusic);
  const musicTracksRef = useRef<MusicTrackItem[]>([]); musicTracksRef.current = musicTracks;
  const activeTrackIdxRef = useRef<number>(-1); activeTrackIdxRef.current = activeTrackIdx;
  const autoPlayMusicOnRecordRef = useRef(true);
  autoPlayMusicOnRecordRef.current = audioSettings.autoPlayMusicOnRecord !== false;

  useEffect(() => {
    audioEngine.setOnContextReset(() => {
      const el = musicAudioRef.current;
      if (el && Number.isFinite(el.currentTime) && el.currentTime > 0) musicResumeTimeRef.current = el.currentTime;
      setMusicElKey((k) => k + 1);
    });
    return () => { audioEngine.setOnContextReset(null); };
  }, [audioEngine, musicAudioRef, musicResumeTimeRef, setMusicElKey]);

  useEffect(() => {
    audioEngine.setMuted(audioSettings.muted);
    audioEngine.setVolumes({ master: audioSettings.masterVolume, engine: audioSettings.engineVolume, sfx: audioSettings.sfxVolume, ambient: audioSettings.ambientVolume, music: audioSettings.musicVolume });
    audioEngine.setEngineClass(audioSettings.engineClass);
    audioEngine.setAutoDucking(audioSettings.autoDucking);
    audioEngine.setSafeRecordNoTts(Boolean(audioSettings.safeRecordNoTts));
    audioEngine.setMusicPlaying(musicPlaying && musicTracks.length > 0);
  }, [audioSettings, audioEngine, musicPlaying, musicTracks.length]);

  const attachMusicAudioRef = useCallback((el: HTMLAudioElement | null) => {
    if (!el) return;
    musicAudioRef.current = el;
    audioEngine.attachMusicElement(el);
  }, [audioEngine, musicAudioRef]);

  useEffect(() => {
    audioEngine.setMusicBufferLoop(shouldAutoLoopSingleTrack(musicTracks.length, audioSettings.loopMusic));
  }, [audioEngine, musicTracks.length, audioSettings.loopMusic]);

  const startMusicTrackPlayback = useCallback((track: MusicTrackItem, opts?: { restart?: boolean }) => {
    const el = musicAudioRef.current;
    audioEngine.unlock(true); audioEngine.setMusicFade(1);
    if (el && !el.paused) el.pause();
    void audioEngine.loadAndPlayMusicBuffer(
      { url: track.url, fileObj: musicFilesRef.current.get(track.url) },
      { loop: musicLoopSingleRef.current, restart: opts?.restart, onEnded: () => { if (!userPausedMusicRef.current) handleNextTrackRef.current(); } },
    ).then((startedBuffer) => {
      if (userPausedMusicRef.current || !musicPlayingRef.current) { if (startedBuffer) audioEngine.pauseMusicBuffer(); return; }
      if (startedBuffer) { usingBufferMusicRef.current = true; if (el && !el.paused) el.pause(); audioEngine.setMusicFade(1); return; }
      usingBufferMusicRef.current = false;
      const activeEl = musicAudioRef.current;
      if (!activeEl) return;
      if (activeEl.getAttribute('src') !== track.url) activeEl.src = track.url;
      if (opts?.restart) { try { activeEl.currentTime = 0; } catch { /* ignore */ } }
      audioEngine.setMusicFade(1);
      void activeEl.play().catch(() => {});
    });
  }, [audioEngine, musicAudioRef]);

  const restoreMusicAfterDownload = useCallback(() => {
    audioEngine.ensureRunning();
    if (userPausedMusicRef.current || !musicPlayingRef.current || musicTracksRef.current.length === 0) return;
    audioEngine.setMusicFade(1);
    const el = musicAudioRef.current;
    if (usingBufferMusicRef.current || audioEngine.isMusicBufferActive()) { if (el && !el.paused) el.pause(); return; }
    if (el && el.paused && el.src) void el.play().catch(() => {});
  }, [audioEngine, musicAudioRef]);

  useEffect(() => {
    const onRecover = () => { if (!document.hidden) restoreMusicAfterDownload(); };
    window.addEventListener('focus', onRecover); document.addEventListener('visibilitychange', onRecover);
    return () => { window.removeEventListener('focus', onRecover); document.removeEventListener('visibilitychange', onRecover); };
  }, [restoreMusicAfterDownload]);

  useEffect(() => {
    if (!musicPlaying && !battleActive && !isRecordingVideo && !directorRecording) return;
    const timer = window.setInterval(() => { if (!document.hidden) restoreMusicAfterDownload(); }, 1500);
    return () => window.clearInterval(timer);
  }, [musicPlaying, battleActive, isRecordingVideo, directorRecording, restoreMusicAfterDownload]);

  const ensureMusicPlayingForRecording = useCallback(() => {
    audioEngine.unlock();
    if (!autoPlayMusicOnRecordRef.current || musicTracksRef.current.length === 0) return;
    userPausedMusicRef.current = false;
    const targetIdx = activeTrackIdxRef.current >= 0 ? activeTrackIdxRef.current : 0;
    if (activeTrackIdxRef.current < 0) setActiveTrackIdx(0);
    setMusicPlaying(true); audioEngine.setMusicFade(1);
    if (audioEngine.isMusicBufferActive()) return;
    const targetTrack = musicTracksRef.current[targetIdx];
    if (targetTrack && !(lastStartedTrackUrlRef.current === targetTrack.url && audioEngine.isMusicBufferActive())) {
      lastStartedTrackUrlRef.current = targetTrack.url;
      startMusicTrackPlayback(targetTrack, { restart: false });
    }
  }, [audioEngine, startMusicTrackPlayback]);

  useEffect(() => {
    const el = musicAudioRef.current;
    if (activeTrackIdx < 0 || !musicPlaying) {
      if (!musicPlaying) { lastStartedTrackUrlRef.current = null; audioEngine.pauseMusicBuffer(); if (el && !el.paused) el.pause(); }
      return;
    }
    const targetTrack = musicTracks[activeTrackIdx];
    if (!targetTrack?.url) return;
    if (lastStartedTrackUrlRef.current === targetTrack.url) { audioEngine.setMusicFade(1); return; }
    lastStartedTrackUrlRef.current = targetTrack.url;
    startMusicTrackPlayback(targetTrack, { restart: true });
    if (audioSettings.crossfadeSec <= 0.1) { audioEngine.setMusicFade(1); return; }
    audioEngine.setMusicFade(0);
    const startMs = performance.now(); const fadeMs = audioSettings.crossfadeSec * 1000;
    const timer = window.setInterval(() => {
      const t = Math.min(1, (performance.now() - startMs) / fadeMs);
      audioEngine.setMusicFade(t);
      if (t >= 1) window.clearInterval(timer);
    }, 50);
    return () => { window.clearInterval(timer); if (musicPlayingRef.current) audioEngine.setMusicFade(1); };
  }, [activeTrackIdx, musicPlaying, musicTracks, audioSettings.crossfadeSec, audioEngine, startMusicTrackPlayback, musicAudioRef]);

  const handleAddMusicTracks = useCallback((files: FileList) => {
    const added: MusicTrackItem[] = Array.from(files).map((f) => {
      const url = URL.createObjectURL(f); musicFilesRef.current.set(url, f);
      return { id: `trk_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`, name: f.name.replace(/\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i, ''), url, source: 'upload', file: f.name };
    });
    if (added.length === 0) return;
    setMusicTracks((prev) => [...prev, ...added]);
    if (activeTrackIdxRef.current === -1) setActiveTrackIdx(0);
  }, []);

  const handleRemoveTrack = useCallback((idx: number) => {
    const curTracks = musicTracksRef.current; const target = curTracks[idx];
    if (!target) return;
    musicFilesRef.current.delete(target.url); audioEngine.clearMusicBufferCache(target.url);
    if (target.source !== 'folder' && target.url.startsWith('blob:')) URL.revokeObjectURL(target.url);
    const next = curTracks.filter((_, i) => i !== idx);
    setMusicTracks(next); setActiveTrackIdx(resolveIndexAfterTrackRemoval(activeTrackIdxRef.current, idx, next.length));
    if (target.url === lastStartedTrackUrlRef.current) lastStartedTrackUrlRef.current = null;
    if (next.length === 0) { usingBufferMusicRef.current = false; lastStartedTrackUrlRef.current = null; setMusicPlaying(false); }
  }, [audioEngine]);

  const handleSelectTrack = useCallback((idx: number) => {
    const track = musicTracksRef.current[idx];
    userPausedMusicRef.current = false; lastStartedTrackUrlRef.current = track?.url ?? null;
    setActiveTrackIdx(idx); setMusicPlaying(true);
    if (track) startMusicTrackPlayback(track, { restart: true });
  }, [startMusicTrackPlayback]);

  const handleNextTrack = useCallback(() => {
    const tracks = musicTracksRef.current; const curIdx = activeTrackIdxRef.current;
    if (tracks.length === 0) return;
    if (shouldAutoLoopSingleTrack(tracks.length, audioSettings.loopMusic)) {
      userPausedMusicRef.current = false; if (tracks[0]) startMusicTrackPlayback(tracks[0], { restart: true }); setMusicPlaying(true); return;
    }
    if (audioSettings.shuffleMusic && tracks.length > 1) {
      userPausedMusicRef.current = false; const next = Math.floor(Math.random() * tracks.length);
      setActiveTrackIdx(next === curIdx ? (next + 1) % tracks.length : next); setMusicPlaying(true); return;
    }
    const nextIdx = curIdx + 1;
    if (nextIdx >= tracks.length) {
      if (audioSettings.loopMusic) { userPausedMusicRef.current = false; setActiveTrackIdx(0); setMusicPlaying(true); }
      else { userPausedMusicRef.current = true; audioEngine.pauseMusicBuffer(); setMusicPlaying(false); }
    } else { userPausedMusicRef.current = false; setActiveTrackIdx(nextIdx); setMusicPlaying(true); }
  }, [audioEngine, audioSettings.shuffleMusic, audioSettings.loopMusic, startMusicTrackPlayback]);
  handleNextTrackRef.current = handleNextTrack;

  const handlePrevTrack = useCallback(() => {
    if (musicTracksRef.current.length === 0) return;
    userPausedMusicRef.current = false;
    setActiveTrackIdx((activeTrackIdxRef.current - 1 + musicTracksRef.current.length) % musicTracksRef.current.length);
    setMusicPlaying(true);
  }, []);

  const handleToggleMusicPlay = useCallback(() => {
    const curTrack = musicTracksRef.current[activeTrackIdxRef.current];
    if (activeTrackIdxRef.current < 0 || !curTrack) return;
    if (musicPlayingRef.current) {
      userPausedMusicRef.current = true; audioEngine.pauseMusicBuffer();
      const el = musicAudioRef.current; if (el && !el.paused) el.pause(); setMusicPlaying(false);
    } else {
      userPausedMusicRef.current = false; lastStartedTrackUrlRef.current = curTrack.url;
      setMusicPlaying(true); startMusicTrackPlayback(curTrack, { restart: false });
    }
  }, [audioEngine, startMusicTrackPlayback, musicAudioRef]);

  const nowPlayingTitle = audioSettings.showNowPlaying && musicPlaying && activeTrackIdx >= 0 ? musicTracks[activeTrackIdx]?.name ?? null : null;

  return {
    musicTracks, activeTrackIdx, musicPlaying, nowPlayingTitle, ...rescan,
    musicPlayingRef, userPausedMusicRef, usingBufferMusicRef, musicTracksRef, handleNextTrackRef,
    attachMusicAudioRef, restoreMusicAfterDownload, ensureMusicPlayingForRecording,
    handleAddMusicTracks, handleRemoveTrack, handleSelectTrack, handleNextTrack, handlePrevTrack, handleToggleMusicPlay,
  };
}
