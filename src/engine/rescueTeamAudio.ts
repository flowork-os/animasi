import type { RescueTeamEvent } from '../sim/rescueTeam/index.ts';
import { resolveCountAudioUrl } from '../sim/videoGen/index.ts';

export interface RescueTeamAudioController {
  setMuted: (muted: boolean) => void;
  setPaused: (paused: boolean) => void;
  setSirenActive: (active: boolean) => void;
  handleEvents: (events: RescueTeamEvent[], lang: 'id' | 'en') => void;
  dispose: () => void;
}

export function createRescueTeamAudio(): RescueTeamAudioController {
  let muted = false;
  let paused = false;
  let disposed = false;
  let sirenWanted = false;
  const sirenEl = typeof Audio !== 'undefined' ? new Audio('/entities/fire_truck/siren.mp3') : null;
  if (sirenEl) {
    sirenEl.loop = true;
    sirenEl.volume = 0.24;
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

  const syncSiren = () => {
    if (!sirenEl || disposed) return;
    if (muted || paused || !sirenWanted) {
      if (!sirenEl.paused) sirenEl.pause();
      return;
    }
    if (sirenEl.paused) void sirenEl.play().catch(() => {});
  };

  return {
    setMuted: (m) => {
      muted = m;
      syncSiren();
    },
    setPaused: (p) => {
      paused = p;
      syncSiren();
    },
    setSirenActive: (active) => {
      sirenWanted = active;
      syncSiren();
    },
    handleEvents: (events, lang) => {
      for (const ev of events) {
        if (ev.type === 'countdown_tick') playUrl(resolveCountAudioUrl(ev.value, lang), 0.72);
        else if (ev.type === 'alarm_dispatch') {
          playUrl('/entities/police_car/siren.mp3', 0.26);
        } else if (ev.type === 'unit_arrived' && ev.isFirst) {
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.45);
        } else if (ev.type === 'fire_extinguished' || ev.type === 'wash_complete' || ev.type === 'finale_start') {
          playUrl('/sfx/aksi/sorak/cheer_01.wav', 0.68);
        }
      }
    },
    dispose: () => {
      disposed = true;
      if (sirenEl) {
        sirenEl.pause();
        sirenEl.src = '';
      }
    },
  };
}
