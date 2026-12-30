import type { MutableRefObject } from 'react';
import { shouldAutoLoopSingleTrack } from '../../sim/musicLibrary.ts';
import type { StudioAudioEngine } from '../../engine/audio.ts';
import type { MusicTrackItem } from '../../sim/types.ts';

interface StudioMusicAudioProps {
  musicElKey: number;
  attachMusicAudioRef: (el: HTMLAudioElement | null) => void;
  musicAudioRef: MutableRefObject<HTMLAudioElement | null>;
  musicResumeTimeRef: MutableRefObject<number>;
  usingBufferMusicRef: MutableRefObject<boolean>;
  musicPlayingRef: MutableRefObject<boolean>;
  userPausedMusicRef: MutableRefObject<boolean>;
  musicTracksRef: MutableRefObject<MusicTrackItem[]>;
  handleNextTrackRef: MutableRefObject<() => void>;
  musicTracks: MusicTrackItem[];
  activeTrackIdx: number;
  loopMusic: boolean;
  audioEngine: StudioAudioEngine;
  restoreMusicAfterDownload: () => void;
  handleNextTrack: () => void;
  showToast: (msg: string, durationMs?: number) => void;
}

export function StudioMusicAudio(p: StudioMusicAudioProps) {
  return (
    <audio
      key={p.musicElKey}
      ref={p.attachMusicAudioRef}
      src={p.activeTrackIdx >= 0 ? p.musicTracks[p.activeTrackIdx]?.url : undefined}
      preload="auto"
      loop={shouldAutoLoopSingleTrack(p.musicTracks.length, p.loopMusic)}
      onCanPlay={() => {
        const el = p.musicAudioRef.current;
        if (!el || p.usingBufferMusicRef.current || p.audioEngine.isMusicBufferActive()) return;
        if (p.musicResumeTimeRef.current > 0) {
          try { el.currentTime = p.musicResumeTimeRef.current; } catch { /* ignore */ }
          p.musicResumeTimeRef.current = 0;
        }
        if (p.musicPlayingRef.current && !p.userPausedMusicRef.current && el.paused) {
          p.audioEngine.ensureRunning();
          p.audioEngine.setMusicFade(1);
          void el.play().catch(() => {});
        }
      }}
      onPause={() => {
        if (p.usingBufferMusicRef.current || p.audioEngine.isMusicBufferActive()) return;
        if (p.musicPlayingRef.current && !p.userPausedMusicRef.current) {
          window.setTimeout(() => p.restoreMusicAfterDownload(), 120);
        }
      }}
      onStalled={() => {
        if (p.usingBufferMusicRef.current || p.audioEngine.isMusicBufferActive()) return;
        if (p.musicPlayingRef.current && !p.userPausedMusicRef.current) {
          window.setTimeout(() => p.restoreMusicAfterDownload(), 250);
        }
      }}
      onError={() => {
        if (p.usingBufferMusicRef.current || p.audioEngine.isMusicBufferActive()) return;
        if (p.musicTracksRef.current.length > 1) p.handleNextTrackRef.current();
        else if (p.musicPlayingRef.current) p.showToast('File musik gagal diputar. Coba format MP3/WAV/OGG lain.');
      }}
      onEnded={() => {
        if (p.usingBufferMusicRef.current || p.audioEngine.isMusicBufferActive()) return;
        p.handleNextTrack();
      }}
      className="hidden"
    />
  );
}
