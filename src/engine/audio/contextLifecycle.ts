import type { AudioRuntime } from './runtime.ts';
import { buildAudioGraph } from './buildAudioGraph.ts';
import { clearAllSandboxTimers } from './sandboxAndGains.ts';
import {
  captureMusicBufferOffset,
  connectMusicElementToGraph,
  detachMusicBufferSource,
  resumeIfSuspended,
} from './musicPlayer.ts';
import { ensureRecordDest } from './recordingTap.ts';

export function resetRuntimeStateForNewContext(
  rt: AudioRuntime,
  stopRealEngineLoop: (immediate?: boolean) => void,
  preserveMusicBufferState = false,
): void {
  if (preserveMusicBufferState) {
    captureMusicBufferOffset(rt);
  }
  if (rt.ctx && rt.ctxStateChangeHandler) {
    try {
      rt.ctx.removeEventListener('statechange', rt.ctxStateChangeHandler);
    } catch {
      // ignore
    }
  }
  rt.ctxStateChangeHandler = null;
  detachMusicBufferSource(rt);
  if (!preserveMusicBufferState) {
    rt.musicBufferPlaying = false;
    rt.musicBufferOffsetSec = 0;
    rt.musicBufferUrl = null;
    rt.musicBufferDurationSec = 0;
    rt.musicBufferOnEnded = null;
  }
  rt.ctx = null;
  rt.masterGain = null;
  rt.engineGain = null;
  rt.engineOsc = null;
  rt.engineSubOsc = null;
  rt.engineFilter = null;
  rt.engineWhineOsc = null;
  rt.engineWhineGain = null;
  rt.engineNoiseFilter = null;
  rt.engineNoiseGain = null;
  stopRealEngineLoop(true);
  rt.lastEnginePulseAt = 0;
  rt.prevEngineSpeedAbs = 0;
  rt.lastAirBrakeAt = 0;
  rt.lastTrailerRattleAt = 0;
  rt.lastStepAtByAsset.clear();
  rt.stepSideToggle.clear();
  rt.lastMovingSirenAt.clear();
  rt.ambientGain = null;
  rt.ambientFilter = null;
  rt.limiter = null;
  rt.sfxGainNode = null;
  rt.sfxLimiter = null;
  rt.engineBus = null;
  rt.sirenBus = null;
  rt.vocalBus = null;
  rt.worldSfxBus = null;
  rt.stepBus = null;
  rt.eduBus = null;
  clearAllSandboxTimers(rt);
  rt.echoInput = null;
  rt.musicBus = null;
  rt.noiseBuffer = null;
  rt.recordDest = null;
  rt.recordKeepaliveOsc = null;
  rt.recordKeepaliveGain = null;
  rt.hornOsc = null;
  rt.hornGain = null;
  rt.sfxBuffers.clear();
  rt.lastSfxIdxByFolder.clear();
  rt.sfxLoadPromise = null;
  rt.lastWeaponSfxAt = 0;
  rt.lastExplosionSfxAt = 0;
  rt.lastWaterSfxAt = 0;
  rt.lastCrashAt = 0;
  rt.lastScreamAt = 0;
  rt.lastTickTime = 0;
  rt.lastAutoExplodeReactAt = -99;
  rt.lastAutoCrashReactAt = -99;
  rt.lastVocalAtByKind = {};
  rt.activeWeaponVoices = 0;
  rt.activeExplosionVoices = 0;
  rt.activeVocalVoices = 0;
  rt.lastAppliedMusicGain = -1;
  rt.lastAppliedMasterGain = -1;
  rt.speechDuckUntil = 0;
  if (rt.speechDuckTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(rt.speechDuckTimer);
    rt.speechDuckTimer = null;
  }
}

export function unlockAudioContext(
  rt: AudioRuntime,
  deps: {
    loadAiSfxPack: (forceRescan?: boolean) => Promise<number>;
    stopRealEngineLoop: (immediate?: boolean) => void;
  },
  skipInitialSfxLoad = false,
): void {
  if (rt.started) {
    if (rt.ctx && rt.ctx.state === 'closed') {
      const hadBoundMusic = Boolean(rt.musicEl && rt.musicSourceMap.has(rt.musicEl));
      rt.started = false;
      resetRuntimeStateForNewContext(rt, deps.stopRealEngineLoop, true);
      if (hadBoundMusic) {
        rt.onContextReset?.();
      }
    } else {
      resumeIfSuspended(rt);
      if (rt.musicEl && !rt.musicSourceMap.has(rt.musicEl)) {
        connectMusicElementToGraph(rt, rt.musicEl);
      }
      ensureRecordDest(rt);
      if (!skipInitialSfxLoad && rt.sfxBuffers.size === 0 && !rt.sfxLoadPromise) {
        void deps.loadAiSfxPack();
      }
      return;
    }
  }
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    rt.ctx = new AudioCtx();
    const ctxRef = rt.ctx;
    const onStateChange = () => {
      if (rt.ctx !== ctxRef || rt.muted || !rt.started) return;
      const st = ctxRef.state as string;
      if (st === 'suspended' || st === 'interrupted') {
        const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
        if (nowMs - rt.lastCtxStateResumeAtMs > 200) {
          rt.lastCtxStateResumeAtMs = nowMs;
          void ctxRef.resume().catch(() => {});
        }
      }
    };
    rt.ctxStateChangeHandler = onStateChange;
    ctxRef.addEventListener('statechange', onStateChange);
    buildAudioGraph(rt);
    rt.started = true;
    if (!skipInitialSfxLoad) {
      void deps.loadAiSfxPack();
    }
    if (rt.musicEl) {
      connectMusicElementToGraph(rt, rt.musicEl);
    }
  } catch {
    // Ignore audio errors in restricted environments
  }
}

export function ensureContextReady(
  rt: AudioRuntime,
  unlock: (skipInitialSfxLoad?: boolean) => void,
  loadAiSfxPack: (forceRescan?: boolean) => Promise<number>,
): boolean {
  if (!rt.started || rt.muted) return false;
  if (!rt.ctx || rt.ctx.state === 'closed') {
    unlock(false);
  } else {
    resumeIfSuspended(rt);
    if (rt.sfxBuffers.size === 0 && !rt.sfxLoadPromise) {
      void loadAiSfxPack(false);
    }
  }
  return Boolean(rt.ctx && rt.masterGain);
}

export function disposeAudioRuntime(
  rt: AudioRuntime,
  setHorn: (on: boolean) => void,
  stopRealEngineLoop: (immediate?: boolean) => void,
): void {
  setHorn(false);
  const oldCtx = rt.ctx;
  try {
    rt.engineOsc?.stop();
    rt.engineSubOsc?.stop();
    void oldCtx?.close();
  } catch {
    // ignore
  }
  resetRuntimeStateForNewContext(rt, stopRealEngineLoop, false);
  rt.started = false;
}
