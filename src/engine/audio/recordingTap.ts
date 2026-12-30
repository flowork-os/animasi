import type { AudioRuntime } from './runtime.ts';
import { resumeIfSuspended, startMusicBufferNode } from './musicPlayer.ts';
import { syncBusGains } from './sandboxAndGains.ts';

export function ensureRecordDest(rt: AudioRuntime): MediaStreamAudioDestinationNode | null {
  if (!rt.ctx || !rt.limiter || typeof rt.ctx.createMediaStreamDestination !== 'function') {
    return null;
  }
  const existing = rt.recordDest;
  const hasLiveTrack = existing
    ? existing.stream.getAudioTracks().some((t) => t.readyState === 'live')
    : false;
  if (existing && hasLiveTrack) return existing;
  try {
    if (existing) {
      try {
        rt.limiter.disconnect(existing);
      } catch {
        // ignore if already disconnected
      }
    }
    const nextDest = rt.ctx.createMediaStreamDestination();
    rt.limiter.connect(nextDest);
    rt.recordDest = nextDest;
    if (rt.recordKeepaliveOsc) {
      try {
        rt.recordKeepaliveOsc.stop();
        rt.recordKeepaliveOsc.disconnect();
        rt.recordKeepaliveGain?.disconnect();
      } catch {
        // ignore
      }
      rt.recordKeepaliveOsc = null;
      rt.recordKeepaliveGain = null;
    }
    return nextDest;
  } catch {
    return existing;
  }
}

export function ensureRunning(
  rt: AudioRuntime,
  unlock: (skipInitialSfxLoad?: boolean) => void,
): void {
  unlock();
  resumeIfSuspended(rt);
  if (rt.speechDuckUntil > 0 && performance.now() >= rt.speechDuckUntil) {
    rt.speechDuckUntil = 0;
  }
  syncBusGains(rt);
  ensureRecordDest(rt);
  if (rt.musicBufferPlaying && !rt.musicBufferSource && rt.musicBufferUrl) {
    const cached = rt.musicBufferCache.get(rt.musicBufferUrl);
    if (cached) {
      startMusicBufferNode(
        rt,
        cached,
        rt.musicBufferUrl,
        rt.musicBufferOffsetSec,
        rt.musicBufferLoop,
        rt.musicBufferOnEnded ?? undefined,
      );
    }
  }
  if (rt.musicEl && rt.musicSourceMap.get(rt.musicEl)?.ctx === rt.ctx) {
    if (rt.musicEl.muted) rt.musicEl.muted = false;
    if (rt.musicEl.volume !== 1) rt.musicEl.volume = 1;
  }
}

export function getRecordingAudioTracks(
  rt: AudioRuntime,
  ensureRunningFn: () => void,
  clone = false,
): MediaStreamTrack[] {
  ensureRunningFn();
  const dest = ensureRecordDest(rt);
  if (!dest) return [];
  const live = dest.stream.getAudioTracks().filter((t) => t.readyState === 'live');
  if (!clone) return live;
  return live.map((t) => {
    try {
      return t.clone();
    } catch {
      return t;
    }
  });
}

export function setRecordingActive(
  rt: AudioRuntime,
  deps: {
    unlock: (skipInitialSfxLoad?: boolean) => void;
    getAiSfxCount: () => number;
    loadAiSfxPack: (forceRescan?: boolean) => Promise<number>;
  },
  active: boolean,
): void {
  if (active) {
    deps.unlock();
    if (deps.getAiSfxCount() === 0) {
      void deps.loadAiSfxPack(false);
    }
    if (rt.ctx && rt.recordDest && !rt.recordKeepaliveOsc) {
      try {
        const osc = rt.ctx.createOscillator();
        const g = rt.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = 18;
        g.gain.value = 0.00004;
        osc.connect(g);
        g.connect(rt.recordDest);
        osc.start();
        rt.recordKeepaliveOsc = osc;
        rt.recordKeepaliveGain = g;
      } catch {
        // ignore
      }
    }
  } else if (rt.recordKeepaliveOsc) {
    try {
      rt.recordKeepaliveOsc.stop();
      rt.recordKeepaliveOsc.disconnect();
      rt.recordKeepaliveGain?.disconnect();
    } catch {
      // ignore
    }
    rt.recordKeepaliveOsc = null;
    rt.recordKeepaliveGain = null;
  }
}
