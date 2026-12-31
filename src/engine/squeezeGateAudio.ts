import type { SqueezeGateEvent } from '../sim/squeezeGate/index.ts';
import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import { resolveHeroEngineUrl } from './crashRaceAudio.ts';

export interface SqueezeGateAudioController {
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  updateEngine: (assetId: string, speed: number, timeScale: number, active: boolean) => void;
  handleEvents: (events: SqueezeGateEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createSqueezeGateAudio(): SqueezeGateAudioController {
  let muted = false;
  let paused = false;
  let disposed = false;
  let currentAssetId = '';
  const engineEl = typeof Audio !== 'undefined' ? new Audio() : null;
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

  return {
    setMuted: (m) => {
      muted = m;
      if (engineEl && m) engineEl.volume = 0;
    },
    setPaused: (p) => {
      paused = p;
      if (engineEl && p) engineEl.pause();
    },
    updateEngine: (assetId, speed, timeScale, active) => {
      if (!engineEl || disposed) return;
      if (assetId && assetId !== currentAssetId) {
        currentAssetId = assetId;
        engineEl.src = resolveHeroEngineUrl(assetId);
      }
      if (muted || paused || !active || Math.abs(speed) < 0.8) {
        engineEl.volume = Math.max(0, engineEl.volume - 0.08);
        if (engineEl.volume < 0.01 && !engineEl.paused) engineEl.pause();
        return;
      }
      if (engineEl.paused) void engineEl.play().catch(() => {});
      engineEl.volume = 0.25;
      engineEl.playbackRate = Math.max(0.65, Math.min(1.55, (0.85 + Math.abs(speed) / 30) * Math.max(0.6, timeScale)));
    },
    handleEvents: (events, lang) => {
      for (const ev of events) {
        if (ev.type === 'countdown_tick') {
          playUrl(resolveCountAudioUrl(ev.value, lang), 0.72);
        } else if (ev.type === 'contender_launch') {
          playUrl('/weapons/tank_cannon/fire.mp3', 0.42);
        } else if (ev.type === 'gate_pass') {
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.6);
        } else if (ev.type === 'gate_bonk') {
          playUrl('/weapons/tank_cannon/impact.mp3', 0.76);
          playUrl('/sfx/aksi/kaget/yelp_02.wav', 0.45);
        } else if (ev.type === 'finale_start') {
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.75);
        }
      }
    },
    dispose: () => {
      disposed = true;
      if (engineEl) {
        engineEl.pause();
        engineEl.src = '';
      }
    },
  };
}
