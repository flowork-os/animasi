import type { FragileBridgeEvent } from '../sim/fragileBridge/index.ts';
import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';
import { resolveHeroEngineUrl } from './crashRaceAudio.ts';

export interface FragileBridgeAudioController {
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  updateEngine: (assetId: string, speed: number, timeScale: number, active: boolean) => void;
  handleEvents: (events: FragileBridgeEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createFragileBridgeAudio(): FragileBridgeAudioController {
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
      engineEl.playbackRate = Math.max(0.65, Math.min(1.55, (0.85 + Math.abs(speed) / 28) * Math.max(0.6, timeScale)));
    },
    handleEvents: (events, lang) => {
      for (const ev of events) {
        if (ev.type === 'countdown_tick') playUrl(resolveCountAudioUrl(ev.value, lang), 0.72);
        else if (ev.type === 'plank_crack') playUrl('/weapons/tank_cannon/fire.mp3', 0.22);
        else if (ev.type === 'plank_break') playUrl('/weapons/tank_cannon/impact.mp3', 0.65);
        else if (ev.type === 'splash_fall') playUrl('/sfx/aksi/kaget/yelp_02.wav', 0.5);
        else if (ev.type === 'wash_enter' || ev.type === 'contender_pass' || ev.type === 'finale_start') {
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.68);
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
