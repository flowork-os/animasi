import { clampVolumeUnit, computeBufferResumeOffset } from '../../sim/musicLibrary.ts';
import type { AudioRuntime } from './runtime.ts';
import { applyMusicDuckVolume } from './sandboxAndGains.ts';

export function captureMusicBufferOffset(rt: AudioRuntime): void {
  if (!rt.musicBufferSource || !rt.ctx || !rt.musicBufferPlaying) return;
  rt.musicBufferOffsetSec = computeBufferResumeOffset(
    rt.musicBufferOffsetSec,
    rt.musicBufferStartedAtCtxTime,
    rt.ctx.currentTime,
    rt.musicBufferDurationSec,
    rt.musicBufferLoop,
  );
}

export function detachMusicBufferSource(rt: AudioRuntime): void {
  const src = rt.musicBufferSource;
  rt.musicBufferSource = null;
  if (src) {
    try {
      src.onended = null;
      src.stop();
      src.disconnect();
    } catch {
      // already stopped
    }
  }
}

export function resumeIfSuspended(rt: AudioRuntime): void {
  if (rt.ctx && (rt.ctx.state === 'suspended' || (rt.ctx.state as string) === 'interrupted')) {
    void rt.ctx.resume().catch(() => {});
  }
}

export function startMusicBufferNode(
  rt: AudioRuntime,
  buffer: AudioBuffer,
  url: string,
  offsetSec: number,
  loop: boolean,
  onEnded?: () => void,
): boolean {
  if (!rt.ctx || !rt.musicBus) return false;
  resumeIfSuspended(rt);
  detachMusicBufferSource(rt);
  const safeDur = Number.isFinite(buffer.duration) && buffer.duration > 0 ? buffer.duration : 0;
  if (safeDur <= 0) return false;
  const safeOffset = loop ? Math.max(0, offsetSec) % safeDur : Math.max(0, Math.min(safeDur - 0.01, offsetSec));
  const src = rt.ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = loop;
  src.connect(rt.musicBus);
  rt.musicBufferSource = src;
  rt.musicBufferUrl = url;
  rt.musicBufferDurationSec = safeDur;
  rt.musicBufferOffsetSec = safeOffset;
  rt.musicBufferStartedAtCtxTime = rt.ctx.currentTime;
  rt.musicBufferLoop = loop;
  rt.musicBufferPlaying = true;
  rt.musicBufferOnEnded = onEnded ?? null;
  src.onended = () => {
    if (rt.musicBufferSource !== src || !rt.musicBufferPlaying) return;
    rt.musicBufferSource = null;
    if (rt.musicBufferLoop) return;
    rt.musicBufferOffsetSec = 0;
    rt.musicBufferPlaying = false;
    const cb = rt.musicBufferOnEnded;
    cb?.();
  };
  try {
    src.start(0, safeOffset);
    rt.lastAppliedMusicGain = -1;
    applyMusicDuckVolume(rt);
    return true;
  } catch {
    rt.musicBufferSource = null;
    rt.musicBufferPlaying = false;
    return false;
  }
}

export async function loadAndPlayMusicBuffer(
  rt: AudioRuntime,
  unlock: (skipInitialSfxLoad?: boolean) => void,
  track: { url: string; fileObj?: File },
  opts: { loop: boolean; restart?: boolean; onEnded?: () => void },
): Promise<boolean> {
  unlock(true);
  if (!rt.ctx || !rt.musicBus) return false;
  resumeIfSuspended(rt);
  const seq = ++rt.musicBufferSeq;
  const isSameTrack = rt.musicBufferUrl === track.url;
  const wantOffset = !opts.restart && isSameTrack ? rt.musicBufferOffsetSec : 0;

  const cached = rt.musicBufferCache.get(track.url);
  if (cached) {
    if (seq !== rt.musicBufferSeq) return false;
    if (isSameTrack && rt.musicBufferPlaying && rt.musicBufferSource && !opts.restart) {
      rt.musicBufferLoop = opts.loop;
      rt.musicBufferSource.loop = opts.loop;
      rt.musicBufferOnEnded = opts.onEnded ?? null;
      resumeIfSuspended(rt);
      return true;
    }
    return startMusicBufferNode(rt, cached, track.url, wantOffset, opts.loop, opts.onEnded);
  }

  if (track.fileObj && track.fileObj.size > 40 * 1024 * 1024) {
    return false;
  }

  try {
    let ab: ArrayBuffer;
    if (track.fileObj) {
      ab = await track.fileObj.arrayBuffer();
    } else {
      const res = await fetch(track.url);
      if (!res.ok) return false;
      ab = await res.arrayBuffer();
    }
    if (seq !== rt.musicBufferSeq) return false;
    const ctx = rt.ctx;
    if (!ctx || ctx.state === 'closed') return false;
    const buffer = await ctx.decodeAudioData(ab.slice(0));
    if (seq !== rt.musicBufferSeq) return false;
    rt.musicBufferCache.set(track.url, buffer);
    return startMusicBufferNode(rt, buffer, track.url, 0, opts.loop, opts.onEnded);
  } catch {
    return false;
  }
}

export function pauseMusicBuffer(rt: AudioRuntime): void {
  rt.musicBufferSeq += 1;
  captureMusicBufferOffset(rt);
  rt.musicBufferPlaying = false;
  detachMusicBufferSource(rt);
}

export function stopMusicBuffer(rt: AudioRuntime): void {
  rt.musicBufferSeq += 1;
  rt.musicBufferPlaying = false;
  rt.musicBufferOffsetSec = 0;
  rt.musicBufferUrl = null;
  rt.musicBufferDurationSec = 0;
  rt.musicBufferOnEnded = null;
  detachMusicBufferSource(rt);
}

export function setMusicBufferLoop(rt: AudioRuntime, loop: boolean): void {
  rt.musicBufferLoop = loop;
  if (rt.musicBufferSource) {
    rt.musicBufferSource.loop = loop;
  }
}

export function clearMusicBufferCache(rt: AudioRuntime, url?: string): void {
  if (url) {
    rt.musicBufferCache.delete(url);
    if (rt.musicBufferUrl === url) {
      stopMusicBuffer(rt);
    }
  } else {
    rt.musicBufferCache.clear();
  }
}

export function connectMusicElementToGraph(rt: AudioRuntime, el: HTMLAudioElement): void {
  if (!rt.ctx || (!rt.musicBus && !rt.masterGain)) return;
  const existing = rt.musicSourceMap.get(el);
  if (existing) {
    if (existing.ctx === rt.ctx) return;
    return;
  }
  try {
    const src = rt.ctx.createMediaElementSource(el);
    src.connect(rt.musicBus ?? rt.masterGain!);
    rt.musicSourceMap.set(el, { ctx: rt.ctx, node: src });
    el.muted = false;
    el.volume = 1;
    rt.lastAppliedMusicGain = -1;
    applyMusicDuckVolume(rt);
  } catch {
    // Element may already be bound or cross-origin restricted
  }
}

export function attachMusicElement(rt: AudioRuntime, el: HTMLAudioElement | null): void {
  if (!el) return;
  rt.musicEl = el;
  if (rt.started) {
    connectMusicElementToGraph(rt, el);
  } else {
    el.muted = rt.muted;
    el.volume = clampVolumeUnit(rt.musicVol * rt.musicFade);
  }
}
