import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import type { CrashEvent } from '../sim/crashRace/index.ts';

const VEHICLE_ENGINE_URLS: Readonly<Record<string, string>> = {
  supercar_svj: '/entities/supercar_svj/engine.mp3',
  sport_car: '/entities/sport_car/engine.mp3',
  monster_truck: '/entities/monster_truck/engine.mp3',
  pickup_raptor: '/entities/pickup_raptor/engine.mp3',
  suv_g63: '/entities/suv_g63/engine.mp3',
  suv_offroad: '/entities/suv_offroad/engine.mp3',
  dump_truck: '/entities/dump_truck/engine.mp3',
  city_bus: '/entities/city_bus/engine.mp3',
  cargo_truck: '/entities/cargo_truck/engine.mp3',
  cargo_trailer: '/entities/cargo_trailer/engine.mp3',
  farm_tractor: '/entities/farm_tractor/engine.mp3',
  heavy_tractor: '/entities/heavy_tractor/engine.mp3',
  gank_motor: '/entities/gank_motor/engine.mp3',
  tank_mini: '/entities/tank_mini/engine.mp3',
  tank_abrams: '/entities/tank_abrams/engine.mp3',
  tank_leopard: '/entities/tank_leopard/engine.mp3',
  tank_merkava: '/entities/tank_merkava/engine.mp3',
  tank_t90: '/entities/tank_t90/engine.mp3',
  helicopter: '/entities/helicopter/engine.mp3',
  light_jet: '/entities/light_jet/engine.mp3',
  prop_plane: '/entities/prop_plane/engine.mp3',
  police_car: '/entities/police_car/siren.mp3',
  fire_truck: '/entities/fire_truck/siren.mp3',
  ambulance: '/entities/ambulance/siren.mp3',
};

export function resolveHeroEngineUrl(assetId: string): string {
  return VEHICLE_ENGINE_URLS[assetId] ?? '/entities/supercar_svj/engine.mp3';
}

export interface CrashRaceAudioController {
  setMuted: (muted: boolean) => void;
  isMuted: () => boolean;
  setPaused: (paused: boolean) => void;
  updateEngine: (speed: number, timeScale: number, racing: boolean) => void;
  handleEvents: (events: CrashEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

/**
 * Live audio controller for Stunt Crash Race:
 * loops the real hero vehicle engine.mp3 with speed & slow-mo pitch modulation,
 * plays verified public/sfx + weapon impact/explosion + siren + cheer clips,
 * and layers procedural Web Audio whoosh/boing sweeps.
 */
export function createCrashRaceAudio(heroAssetId: string): CrashRaceAudioController {
  let muted = false;
  let paused = false;
  let disposed = false;
  let lastImpactAt = 0;
  let lastLaunchAt = 0;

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
      // Ignore autoplay errors silently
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
      // Ignore audio scheduling errors
    }
  };

  const updateEngine = (speed: number, timeScale: number, racing: boolean) => {
    if (!engineEl || disposed) return;
    if (muted || paused) {
      if (!engineEl.paused) engineEl.pause();
      return;
    }
    if (engineEl.paused) {
      void engineEl.play().catch(() => {});
    }
    const norm = Math.max(0, Math.min(1, speed / 52));
    const slowDrop = timeScale < 0.85 ? 0.62 : 1.0;
    const rate = (racing ? 0.88 + norm * 0.92 : 0.72) * slowDrop;
    engineEl.playbackRate = Math.max(0.45, Math.min(1.95, rate));
    engineEl.volume = racing ? 0.24 + norm * 0.22 : 0.14;
  };

  const handleEvents = (events: CrashEvent[], lang: 'id' | 'en') => {
    if (muted || paused || disposed || events.length === 0) return;
    const now = performance.now();
    for (const ev of events) {
      if (ev.type === 'countdown_tick') {
        playClip(resolveCountAudioUrl(ev.value, lang), 0.75);
        playSweep(ev.value === 1 ? 660 : 440, ev.value === 1 ? 880 : 520, 0.12, 0.09, 'triangle');
      } else if (ev.type === 'race_start') {
        playClip('/weapons/tank_cannon/fire.mp3', 0.55, 1.35);
        playSweep(180, 620, 0.35, 0.14, 'sawtooth');
      } else if (ev.type === 'ramp_launch') {
        if (now - lastLaunchAt > 240) {
          lastLaunchAt = now;
          playSweep(190, 740, 0.32, 0.13, 'triangle');
        }
      } else if (ev.type === 'hazard_hit') {
        if (ev.propId === 'trampoline') {
          playSweep(160, 690, 0.28, 0.16, 'sine');
        } else if (now - lastImpactAt > 130) {
          lastImpactAt = now;
          playClip('/weapons/tank_cannon/impact.mp3', 0.58, 0.88 + Math.random() * 0.28);
        }
      } else if (ev.type === 'crash_flip') {
        playClip('/weapons/tank_cannon/impact.mp3', 0.85, 0.78);
        playSweep(520, 110, 0.42, 0.16, 'sawtooth');
      } else if (ev.type === 'vehicle_burning') {
        playSweep(140, 320, 0.22, 0.09, 'square');
      } else if (ev.type === 'vehicle_exploded') {
        playClip('/weapons/tank_cannon/explosion.mp3', 0.92, 0.95);
        playSweep(140, 45, 0.55, 0.22, 'sawtooth');
      } else if (ev.type === 'rescue_enter') {
        playClip('/entities/fire_truck/siren.mp3', 0.62, 1.0);
      } else if (ev.type === 'edu_question') {
        playClip(ev.audioUrl, 0.95);
        playSweep(380, 620, 0.18, 0.08, 'triangle');
      } else if (ev.type === 'edu_correct') {
        playClip(ev.audioUrl, 0.88);
        playSweep(280, 960, 0.34, 0.14, 'triangle');
      } else if (ev.type === 'edu_wrong') {
        playClip('/weapons/tank_cannon/impact.mp3', 0.62, 0.85);
        playSweep(340, 120, 0.28, 0.14, 'sawtooth');
      } else if (ev.type === 'race_finish') {
        playClip('/sfx/aksi/sorak/cheer_01.wav', 0.78, 1.0);
        playClip(`/sfx/edu/pujian_${lang}/pujian_${lang}_01.mp3`, 0.9, 1.0);
      }
    }
  };

  return {
    setMuted: (m) => {
      muted = m;
      if (m) {
        engineEl?.pause();
        activeClips.forEach((a) => { a.pause(); });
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
