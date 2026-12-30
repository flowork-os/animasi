import type { EngineSoundClass } from '../../sim/types.ts';
import { computeVehicleAudioParams, resolveVehicleMovementSound } from '../../sim/movementSounds.ts';
import { normalizeSfxFolderKey } from '../../sim/sfxLibrary.ts';
import { getEntityAudioUrl, hasEntityBundle } from '../../entities/loader.ts';
import type { AudioRuntime } from './runtime.ts';
import { applyMusicDuckVolume, getEngineDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { playVehiclePulse } from './vehiclePulse.ts';

export function setEngineAsset(
  rt: AudioRuntime,
  assetId: string | null | undefined,
  cls: EngineSoundClass,
): void {
  rt.currentClass = cls;
  rt.currentAssetId = assetId ?? null;
  if (!rt.engineOsc || !rt.engineSubOsc || !rt.engineFilter) return;
  const profile = resolveVehicleMovementSound(rt.currentAssetId, cls);
  rt.engineOsc.type = profile.oscType;
  rt.engineSubOsc.type = profile.subOscType;
  rt.engineFilter.Q.value = profile.filterQ;
}

export function stopRealEngineLoop(rt: AudioRuntime, immediate = false): void {
  const src = rt.realEngineLoopSource;
  const g = rt.realEngineLoopGain;
  rt.realEngineLoopSource = null;
  rt.realEngineLoopGain = null;
  rt.realEngineLoopAssetId = null;
  if (!src) return;
  try {
    if (g && rt.ctx && !immediate) {
      const now = rt.ctx.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setTargetAtTime(0, now, 0.035);
      src.stop(now + 0.14);
    } else {
      src.stop();
    }
  } catch {
    // already stopped
  }
  if (immediate) {
    try {
      src.disconnect();
      g?.disconnect();
    } catch {
      // ignore
    }
  }
}

export function updateEngine(
  rt: AudioRuntime,
  active: boolean,
  speedAbs: number,
  maxSpeed: number,
  distanceScale = 1,
): void {
  if (!rt.started || !rt.ctx || !rt.engineGain || !rt.engineOsc || !rt.engineSubOsc || !rt.engineFilter) {
    return;
  }
  const now = rt.ctx.currentTime;
  const distScale = Math.max(0, Math.min(1, distanceScale));
  const allowEngine =
    active &&
    !rt.muted &&
    rt.engineVol > 0.001 &&
    distScale > 0.015 &&
    Math.abs(speedAbs) >= 0.25 &&
    isChannelAllowed(rt, 'engine');
  if (!allowEngine) {
    rt.engineGain.gain.setTargetAtTime(0, now, 0.06);
    rt.engineWhineGain?.gain.setTargetAtTime(0, now, 0.06);
    rt.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.06);
    stopRealEngineLoop(rt, false);
    rt.prevEngineSpeedAbs = 0;
    return;
  }
  const profile = resolveVehicleMovementSound(rt.currentAssetId, rt.currentClass);
  const p = computeVehicleAudioParams(profile, speedAbs, maxSpeed);
  const duck = getEngineDuckFactor(rt);

  const migratedEngineUrl =
    rt.currentAssetId && hasEntityBundle(rt.currentAssetId)
      ? getEntityAudioUrl(rt.currentAssetId, 'engine')
      : null;
  const realKey =
    rt.currentAssetId && !hasEntityBundle(rt.currentAssetId)
      ? normalizeSfxFolderKey(`kendaraan_sfx/${rt.currentAssetId}`)
      : '';
  const migratedEngineBuf = migratedEngineUrl ? rt.entityBuffers.get(migratedEngineUrl) : undefined;
  const realPool = migratedEngineBuf
    ? [migratedEngineBuf]
    : realKey
      ? rt.sfxBuffers.get(realKey)
      : undefined;
  const isEmergencySirenVehicle = profile.sirenKind !== 'none';
  if (realPool && realPool.length > 0 && rt.engineBus && !isEmergencySirenVehicle) {
    rt.engineGain.gain.setTargetAtTime(0, now, 0.03);
    rt.engineWhineGain?.gain.setTargetAtTime(0, now, 0.03);
    rt.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.03);

    if (rt.realEngineLoopAssetId !== rt.currentAssetId || !rt.realEngineLoopSource || !rt.realEngineLoopGain) {
      stopRealEngineLoop(rt, true);
      const buf = realPool[0];
      const src = rt.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      if (buf.duration > 0.6) {
        src.loopStart = 0.08;
        src.loopEnd = Math.max(0.4, buf.duration - 0.14);
      }
      const g = rt.ctx.createGain();
      g.gain.setValueAtTime(0.001, now);
      src.connect(g);
      g.connect(rt.engineBus);
      try {
        src.start(now, Math.min(0.08, buf.duration * 0.1));
        rt.realEngineLoopSource = src;
        rt.realEngineLoopGain = g;
        rt.realEngineLoopAssetId = rt.currentAssetId;
      } catch {
        // ignore
      }
    }

    if (rt.realEngineLoopSource && rt.realEngineLoopGain) {
      const rate = 0.74 + Math.min(1.0, p.ratio) * 0.58;
      const speedFade = Math.min(1, (Math.abs(speedAbs) - 0.25) / 1.4);
      const targetGain = Math.min(0.85, (0.24 + Math.min(1.0, p.ratio) * 0.42) * speedFade) * rt.engineVol * duck * distScale;
      rt.realEngineLoopSource.playbackRate.setTargetAtTime(rate, now, 0.09);
      rt.realEngineLoopGain.gain.setTargetAtTime(Math.max(0, targetGain), now, 0.08);
      rt.prevEngineSpeedAbs = speedAbs;
      applyMusicDuckVolume(rt);
      return;
    }
  }

  stopRealEngineLoop(rt, false);

  rt.engineOsc.frequency.setTargetAtTime(p.freq, now, 0.06);
  rt.engineSubOsc.frequency.setTargetAtTime(p.subFreq, now, 0.06);
  rt.engineFilter.frequency.setTargetAtTime(p.filterFreq, now, 0.06);
  rt.engineFilter.Q.value = profile.filterQ;
  rt.engineGain.gain.setTargetAtTime(
    Math.max(0, p.gain * rt.engineVol * duck * distScale * (isEmergencySirenVehicle ? 0.35 : 1)),
    now,
    0.07,
  );

  if (rt.engineWhineOsc && rt.engineWhineGain) {
    if (p.whineGain > 0.001) {
      rt.engineWhineOsc.frequency.setTargetAtTime(p.whineFreq, now, 0.07);
      rt.engineWhineGain.gain.setTargetAtTime(p.whineGain * rt.engineVol * duck * distScale, now, 0.08);
    } else {
      rt.engineWhineGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  if (rt.engineNoiseFilter && rt.engineNoiseGain) {
    if (p.noiseGain > 0.001) {
      rt.engineNoiseFilter.frequency.setTargetAtTime(p.noiseFreq, now, 0.08);
      rt.engineNoiseFilter.Q.value = profile.noiseQ ?? 0.9;
      rt.engineNoiseGain.gain.setTargetAtTime(p.noiseGain * rt.engineVol * duck * distScale, now, 0.08);
    } else {
      rt.engineNoiseGain.gain.setTargetAtTime(0, now, 0.08);
    }
  }

  if (
    profile.pulseKind === 'air_brake' &&
    rt.prevEngineSpeedAbs > 5.2 &&
    speedAbs < 2.2 &&
    now - rt.lastAirBrakeAt > 2.4
  ) {
    rt.lastAirBrakeAt = now;
    playVehiclePulse(rt, 'air_brake', p.ratio, rt.currentAssetId);
  }

  if (
    profile.pulseKind !== 'none' &&
    profile.pulseKind !== 'air_brake' &&
    (speedAbs > 0.35 || profile.pulseKind === 'rotor') &&
    now - rt.lastEnginePulseAt >= p.pulseIntervalSec
  ) {
    rt.lastEnginePulseAt = now;
    playVehiclePulse(rt, profile.pulseKind, p.ratio, rt.currentAssetId);
  }

  rt.prevEngineSpeedAbs = speedAbs;
  applyMusicDuckVolume(rt);
}

export function playTrailerRattle(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  assetId: string,
  speedAbs: number,
): void {
  if (speedAbs < 0.8 || rt.muted || !isChannelAllowed(rt, 'world_sfx')) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain || !rt.noiseBuffer) return;
  const now = rt.ctx.currentTime;
  const interval = Math.max(0.22, 0.62 - Math.min(1, speedAbs / 18) * 0.36);
  if (now - rt.lastTrailerRattleAt < interval) return;
  rt.lastTrailerRattleAt = now;
  const isWood = assetId === 'farm_trailer';
  const bus = getChannelBus(rt, 'world_sfx');
  const src = rt.ctx.createBufferSource();
  src.buffer = rt.noiseBuffer;
  const filt = rt.ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.frequency.value = isWood ? 360 + Math.random() * 140 : 880 + Math.random() * 320;
  filt.Q.value = isWood ? 1.8 : 3.0;
  const g = rt.ctx.createGain();
  const peak = (0.025 + Math.min(1, speedAbs / 18) * 0.03) * rt.sfxVol * getEngineDuckFactor(rt);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.001, now + (isWood ? 0.08 : 0.055));
  src.connect(filt);
  filt.connect(g);
  g.connect(bus);
  src.start(now, Math.random() * 0.7, 0.1);
}
