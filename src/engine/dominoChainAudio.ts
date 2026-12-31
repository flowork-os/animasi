import type { DominoEvent } from '../sim/dominoChain/index.ts';
import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import { resolveHeroEngineUrl } from './crashRaceAudio.ts';

export interface DominoAudioController {
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  updateEngine: (speed: number, timeScale: number, active: boolean) => void;
  handleEvents: (events: DominoEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createDominoChainAudio(heroAssetId: string): DominoAudioController {
  let muted = false;
  let paused = false;
  let disposed = false;
  let ctx: AudioContext | null = null;
  let lastClickAt = 0;

  const ensureCtx = (): AudioContext | null => {
    if (disposed || typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended' && !paused && !muted) {
      void ctx.resume().catch(() => {});
    }
    return ctx;
  };

  const engineEl = typeof Audio !== 'undefined' ? new Audio(resolveHeroEngineUrl(heroAssetId)) : null;
  if (engineEl) {
    engineEl.loop = true;
    engineEl.volume = 0;
  }

  const playUrl = (url: string, volume = 0.65) => {
    if (muted || paused || disposed || typeof Audio === 'undefined') return;
    try {
      const el = new Audio(url);
      el.volume = Math.max(0, Math.min(1, volume));
      void el.play().catch(() => {});
    } catch {
      // ignore autoplay blocks
    }
  };

  const playDominoClick = (progress01: number) => {
    if (muted || paused || disposed) return;
    const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    if (nowMs - lastClickAt < 45) return;
    lastClickAt = nowMs;
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      const baseHz = 360 + progress01 * 560;
      osc.frequency.setValueAtTime(baseHz, t);
      osc.frequency.exponentialRampToValueAtTime(baseHz * 0.42, t + 0.048);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.06);
    } catch {
      // ignore audio context errors
    }
  };

  return {
    setMuted: (m) => {
      muted = m;
      if (engineEl && m) engineEl.volume = 0;
    },
    setPaused: (p) => {
      paused = p;
      if (engineEl && p) engineEl.pause();
    },
    updateEngine: (speed, timeScale, active) => {
      if (!engineEl || disposed) return;
      if (muted || paused || !active || speed < 0.8) {
        engineEl.volume = Math.max(0, engineEl.volume - 0.08);
        if (engineEl.volume < 0.01 && !engineEl.paused) engineEl.pause();
        return;
      }
      if (engineEl.paused) void engineEl.play().catch(() => {});
      engineEl.volume = 0.24;
      engineEl.playbackRate = Math.max(0.65, Math.min(1.55, (0.85 + speed / 38) * Math.max(0.6, timeScale)));
    },
    handleEvents: (events, lang) => {
      for (const ev of events) {
        if (ev.type === 'countdown_tick') {
          playUrl(resolveCountAudioUrl(ev.value, lang), 0.72);
        } else if (ev.type === 'hero_launch') {
          playUrl('/weapons/tank_cannon/fire.mp3', 0.48);
        } else if (ev.type === 'domino_hit') {
          playDominoClick(ev.progress01);
        } else if (ev.type === 'finale_boom') {
          playUrl('/weapons/tank_cannon/explosion.mp3', 0.75);
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.65);
        }
      }
    },
    dispose: () => {
      disposed = true;
      if (engineEl) {
        engineEl.pause();
        engineEl.src = '';
      }
      if (ctx) {
        void ctx.close().catch(() => {});
        ctx = null;
      }
    },
  };
}
