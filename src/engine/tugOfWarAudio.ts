import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import type { TugEvent } from '../sim/tugOfWar/index.ts';
import { resolveHeroEngineUrl } from './crashRaceAudio.ts';

export interface TugAudioController {
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  updateEngine: (intensity01: number, timeScale: number, active: boolean) => void;
  handleEvents: (events: TugEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createTugOfWarAudio(heroAssetId: string): TugAudioController {
  let muted = false;
  let paused = false;
  let disposed = false;
  let ctx: AudioContext | null = null;

  const ensureCtx = (): AudioContext | null => {
    if (muted || disposed || typeof window === 'undefined') return null;
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try { ctx = new AC(); } catch { return null; }
    }
    if (ctx.state === 'suspended') void ctx.resume().catch(() => {});
    return ctx;
  };

  let engineEl: HTMLAudioElement | null = null;
  try {
    engineEl = new Audio(resolveHeroEngineUrl(heroAssetId));
    engineEl.loop = true;
    engineEl.volume = 0.2;
    engineEl.preload = 'auto';
  } catch {
    engineEl = null;
  }

  const activeClips = new Set<HTMLAudioElement>();
  const playClip = (url: string, volume: number, rate = 1.0) => {
    if (muted || paused || disposed || typeof Audio === 'undefined') return;
    try {
      const el = new Audio(url);
      el.volume = Math.max(0, Math.min(1, volume));
      el.playbackRate = Math.max(0.45, Math.min(2.0, rate));
      activeClips.add(el);
      const cleanup = () => activeClips.delete(el);
      el.addEventListener('ended', cleanup, { once: true });
      el.addEventListener('error', cleanup, { once: true });
      void el.play().catch(cleanup);
    } catch {
      // ignore autoplay blocks
    }
  };

  const playSweep = (f0: number, f1: number, durSec: number, gainPeak: number, type: OscillatorType = 'sawtooth') => {
    const ac = ensureCtx();
    if (!ac) return;
    try {
      const now = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, f1), now + durSec);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(gainPeak, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    } catch {
      // ignore scheduling errors
    }
  };

  const updateEngine = (intensity01: number, timeScale: number, active: boolean) => {
    if (!engineEl || disposed) return;
    if (muted || paused) {
      if (!engineEl.paused) engineEl.pause();
      return;
    }
    if (engineEl.paused) void engineEl.play().catch(() => {});
    const slowDrop = timeScale < 0.85 ? 0.62 : 1.0;
    const norm = Math.max(0, Math.min(1, intensity01));
    engineEl.playbackRate = Math.max(0.45, Math.min(1.9, (active ? 0.88 + norm * 0.72 : 0.7) * slowDrop));
    engineEl.volume = active ? 0.2 + norm * 0.22 : 0.12;
  };

  const handleEvents = (events: TugEvent[], lang: 'id' | 'en') => {
    if (muted || paused || disposed || events.length === 0) return;
    for (const ev of events) {
      if (ev.type === 'countdown_tick') {
        playClip(resolveCountAudioUrl(ev.value, lang), 0.75);
        playSweep(ev.value === 1 ? 660 : 440, ev.value === 1 ? 880 : 520, 0.12, 0.09, 'triangle');
      } else if (ev.type === 'match_start') {
        playClip('/weapons/tank_cannon/fire.mp3', 0.52, 1.35);
        playSweep(150, 520, 0.28, 0.12, 'sawtooth');
      } else if (ev.type === 'power_surge') {
        playSweep(240, 860, 0.32, 0.12, 'triangle');
      } else if (ev.type === 'match_ko') {
        playClip('/weapons/tank_cannon/explosion.mp3', 0.82, 0.9);
        playSweep(220, 52, 0.46, 0.16, 'sawtooth');
      } else if (ev.type === 'cliff_drop') {
        playSweep(480, 95, 0.85, 0.14, 'triangle');
      } else if (ev.type === 'cliff_splash') {
        playClip('/weapons/tank_cannon/impact.mp3', 0.85, 0.62);
      } else if (ev.type === 'champion_crowned') {
        playClip('/sfx/aksi/sorak/cheer_01.wav', 0.85, 1.0);
      }
    }
  };

  return {
    setMuted: (m) => {
      muted = m;
      if (m) {
        engineEl?.pause();
        activeClips.forEach((a) => a.pause());
        activeClips.clear();
      }
    },
    setPaused: (p) => {
      paused = p;
      if (p) engineEl?.pause();
    },
    updateEngine,
    handleEvents,
    dispose: () => {
      disposed = true;
      if (engineEl) { engineEl.pause(); engineEl.src = ''; engineEl = null; }
      activeClips.forEach((a) => { a.pause(); a.src = ''; });
      activeClips.clear();
      if (ctx) { void ctx.close().catch(() => {}); ctx = null; }
    },
  };
}
