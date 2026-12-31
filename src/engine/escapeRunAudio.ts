import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import type { EscapeEvent } from '../sim/escapeRun/index.ts';
import { resolveHeroEngineUrl } from './crashRaceAudio.ts';

export interface EscapeRunAudioController {
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  setPaused: (paused: boolean) => void;
  updateEngine: (speed: number, timeScale: number, running: boolean) => void;
  handleEvents: (events: EscapeEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createEscapeRunAudio(heroAssetId: string): EscapeRunAudioController {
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
    if (ctx.state === 'suspended') { void ctx.resume().catch(() => {}); }
    return ctx;
  };

  let engineEl: HTMLAudioElement | null = null;
  try {
    engineEl = new Audio(resolveHeroEngineUrl(heroAssetId));
    engineEl.loop = true;
    engineEl.volume = 0.24;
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
      // Ignore autoplay rejections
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
      // Ignore scheduling errors
    }
  };

  const updateEngine = (speed: number, timeScale: number, running: boolean) => {
    if (!engineEl || disposed) return;
    if (muted || paused) {
      if (!engineEl.paused) engineEl.pause();
      return;
    }
    if (engineEl.paused) void engineEl.play().catch(() => {});
    const norm = Math.max(0, Math.min(1, speed / 48));
    const slowDrop = timeScale < 0.85 ? 0.62 : 1.0;
    engineEl.playbackRate = Math.max(0.45, Math.min(1.95, (running ? 0.9 + norm * 0.88 : 0.72) * slowDrop));
    engineEl.volume = running ? 0.24 + norm * 0.2 : 0.14;
  };

  const handleEvents = (events: EscapeEvent[], lang: 'id' | 'en') => {
    if (muted || paused || disposed || events.length === 0) return;
    for (const ev of events) {
      if (ev.type === 'countdown_tick') {
        playClip(resolveCountAudioUrl(ev.value, lang), 0.75);
        playSweep(ev.value === 1 ? 660 : 440, ev.value === 1 ? 880 : 520, 0.12, 0.09, 'triangle');
      } else if (ev.type === 'escape_start') {
        playClip('/weapons/tank_cannon/fire.mp3', 0.56, 1.3);
        playSweep(180, 620, 0.34, 0.13, 'sawtooth');
      } else if (ev.type === 'ramp_launch') {
        playSweep(170, 740, 0.3, 0.13, ev.kind === 'trampoline' ? 'sine' : 'triangle');
      } else if (ev.type === 'ring_boost') {
        playSweep(320, 1080, 0.36, 0.14, 'triangle');
      } else if (ev.type === 'barrel_hit') {
        playClip('/weapons/tank_cannon/impact.mp3', 0.55, 0.95);
      } else if (ev.type === 'chaser_close') {
        playSweep(120, 72, 0.42, 0.14, 'sawtooth');
      } else if (ev.type === 'racer_crushed') {
        playClip('/weapons/tank_cannon/explosion.mp3', 0.86, 0.88);
        playSweep(240, 52, 0.48, 0.18, 'sawtooth');
      } else if (ev.type === 'escape_finish') {
        playClip('/sfx/aksi/sorak/cheer_01.wav', 0.8, 1.0);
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
    isMuted: () => muted,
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
