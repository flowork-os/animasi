import { getLetterNoteFreq } from '../../sim/pluggable.ts';
import { buildLetterSfxKey, getWeaponSfxFolderCandidates } from '../../sim/sfxLibrary.ts';
import {
  getWeaponLayerSpec,
  shouldTriggerCooldown,
  type VocalReactionKind,
  type WeaponAudioKind,
} from '../../sim/battleVoices.ts';
import type { AudioRuntime } from './runtime.ts';
import { getDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { getDriveCurve, playEduChime, sendEcho, triggerNoiseBurst, triggerSubKick } from './dspPrimitives.ts';
import { playSfxFromFolders, playWeaponBundleSlot } from './sfxPlayback.ts';
import { playWaterSpray } from './weatherAndCrash.ts';

export function playExplosion(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  triggerVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void,
  strength = 0.9,
  opts?: { priority?: boolean; distanceScale?: number; weaponId?: string },
): void {
  if (rt.eduCleanAudioMode || !isChannelAllowed(rt, 'world_sfx')) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const priority = Boolean(opts?.priority);
  const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
  if (distScale <= 0.05) return;
  if (!priority && (!shouldTriggerCooldown(rt.lastExplosionSfxAt, now, 0.16) || rt.activeExplosionVoices >= 3)) return;
  if (priority && !shouldTriggerCooldown(rt.lastExplosionSfxAt, now, 0.07)) return;
  rt.lastExplosionSfxAt = now;
  if (opts?.weaponId) {
    if (playWeaponBundleSlot(rt, ensureReady, opts.weaponId, 'explosion', { gain: Math.min(1.0, strength * distScale), echoMix: 0.22 })) {
      return;
    }
  }
  rt.activeExplosionVoices += 1;

  const bus = getChannelBus(rt, 'world_sfx');
  const voiceAtten = 1 / Math.sqrt(rt.activeExplosionVoices);
  const s = Math.max(0.28, Math.min(1.0, strength)) * distScale * voiceAtten * rt.sfxVol * getDuckFactor(rt);

  const sub = rt.ctx.createOscillator();
  const subGain = rt.ctx.createGain();
  sub.type = 'sawtooth';
  sub.frequency.setValueAtTime(118, now);
  sub.frequency.exponentialRampToValueAtTime(22, now + 0.62);
  const lowFilter = rt.ctx.createBiquadFilter();
  lowFilter.type = 'lowpass';
  lowFilter.frequency.setValueAtTime(340, now);
  lowFilter.frequency.exponentialRampToValueAtTime(52, now + 0.58);
  const shaper = rt.ctx.createWaveShaper();
  shaper.curve = getDriveCurve(rt, 48);
  shaper.oversample = '2x';
  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.84 * s, now + 0.008);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.66);
  sub.connect(lowFilter);
  lowFilter.connect(shaper);
  shaper.connect(subGain);
  subGain.connect(bus);
  sendEcho(rt, subGain, 0.28);
  let releasedBoom = false;
  const releaseBoom = () => {
    if (releasedBoom) return;
    releasedBoom = true;
    rt.activeExplosionVoices = Math.max(0, rt.activeExplosionVoices - 1);
  };
  sub.onended = releaseBoom;
  if (typeof window !== 'undefined') {
    window.setTimeout(releaseBoom, 950);
  }
  try {
    sub.start(now);
    sub.stop(now + 0.68);
  } catch {
    releaseBoom();
  }

  const playedFolderBoom = playSfxFromFolders(rt, ensureReady, ['aksi/ledakan'], {
    gain: Math.min(1.0, 0.95 * distScale * voiceAtten + 0.1),
    rateMin: 0.91,
    rateMax: 1.06,
    echoMix: 0.26,
  });
  if (!playedFolderBoom) {
    triggerNoiseBurst(rt, 'highpass', 1100, 260, 0.7, 0.16, 0.62 * s, 0.24, 34);
    triggerNoiseBurst(rt, 'lowpass', 2100, 150, 0.9, 0.74, 0.68 * s, 0.34, 42);
  }

  if (strength >= 0.62 && distScale >= 0.42 && shouldTriggerCooldown(rt.lastAutoExplodeReactAt, now, 2.3)) {
    rt.lastAutoExplodeReactAt = now;
    triggerVocal(Math.random() < 0.52 ? 'blast' : 'scream', { priority, distanceScale: Math.min(1, distScale + 0.15) });
  }
}

export function playWeaponFire(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  kind: WeaponAudioKind,
  opts?: { priority?: boolean; distanceScale?: number },
): void {
  if (rt.eduCleanAudioMode || !isChannelAllowed(rt, 'world_sfx')) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const priority = Boolean(opts?.priority);
  const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
  if (distScale <= 0.05) return;
  if (!priority && (!shouldTriggerCooldown(rt.lastWeaponSfxAt, now, 0.08) || rt.activeWeaponVoices >= 5)) return;
  if (priority && !shouldTriggerCooldown(rt.lastWeaponSfxAt, now, 0.045)) return;
  rt.lastWeaponSfxAt = now;
  if (playWeaponBundleSlot(rt, ensureReady, kind, 'fire', { gain: Math.min(1.0, 0.92 * distScale + 0.08), echoMix: 0.12 })) {
    return;
  }
  if (kind === 'water_cannon') {
    playWaterSpray(rt, ensureReady);
    return;
  }
  rt.activeWeaponVoices += 1;

  const voiceAtten = 1 / Math.sqrt(rt.activeWeaponVoices);
  const vol = rt.sfxVol * getDuckFactor(rt) * distScale * voiceAtten;
  const spec = getWeaponLayerSpec(kind);
  const bus = getChannelBus(rt, 'world_sfx');

  triggerSubKick(
    rt,
    spec.subStartHz * (0.94 + Math.random() * 0.12),
    spec.subEndHz,
    spec.subDur,
    spec.subGain * vol * 0.78,
    Math.min(44, spec.driveAmount),
  );

  if (
    playSfxFromFolders(rt, ensureReady, getWeaponSfxFolderCandidates(kind), {
      gain: Math.min(1.0, 0.88 * distScale * voiceAtten + 0.08),
      rateMin: 0.94,
      rateMax: 1.07,
      echoMix: spec.echoMix,
    })
  ) {
    rt.activeWeaponVoices = Math.max(0, rt.activeWeaponVoices - 1);
    return;
  }

  triggerNoiseBurst(
    rt,
    spec.crackType,
    spec.crackFreq * (0.92 + Math.random() * 0.16),
    spec.crackEndFreq,
    spec.crackQ,
    spec.crackDur,
    spec.crackGain * vol * 0.72,
    spec.echoMix,
    spec.driveAmount * 0.7,
  );

  const osc = rt.ctx.createOscillator();
  osc.type = spec.bodyWave;
  osc.frequency.setValueAtTime(spec.bodyStartHz * (0.95 + Math.random() * 0.1), now);
  if (spec.bodyMidHz !== undefined) {
    osc.frequency.linearRampToValueAtTime(spec.bodyMidHz, now + spec.bodyDur * 0.35);
  }
  osc.frequency.exponentialRampToValueAtTime(Math.max(24, spec.bodyEndHz), now + spec.bodyDur);

  const gain = rt.ctx.createGain();
  gain.gain.setValueAtTime(0.001, now);
  gain.gain.linearRampToValueAtTime(spec.bodyGain * vol * 0.72, now + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.001, now + spec.bodyDur);

  if (spec.driveAmount > 0) {
    const shaper = rt.ctx.createWaveShaper();
    shaper.curve = getDriveCurve(rt, spec.driveAmount);
    shaper.oversample = '2x';
    osc.connect(shaper);
    shaper.connect(gain);
  } else {
    osc.connect(gain);
  }
  gain.connect(bus);
  sendEcho(rt, gain, spec.echoMix);
  let releasedWeapon = false;
  const releaseWeapon = () => {
    if (releasedWeapon) return;
    releasedWeapon = true;
    rt.activeWeaponVoices = Math.max(0, rt.activeWeaponVoices - 1);
  };
  osc.onended = releaseWeapon;
  if (typeof window !== 'undefined') {
    window.setTimeout(releaseWeapon, Math.max(300, Math.round(spec.bodyDur * 1000) + 320));
  }
  try {
    osc.start(now);
    osc.stop(now + Math.max(spec.bodyDur, 0.06) + 0.03);
  } catch {
    releaseWeapon();
  }
}

export function playSfxPreview(
  rt: AudioRuntime,
  deps: {
    unlock: () => void;
    ensureReady: () => boolean;
    playCrash: (strength?: number) => void;
    playVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void;
  },
  kind: 'shot' | 'explosion' | 'crash' | 'scream' | 'groan' | 'rage' | 'yelp' | 'cheer' | 'letter',
): void {
  deps.unlock();
  if (rt.muted) return;
  switch (kind) {
    case 'shot':
      playWeaponFire(rt, deps.ensureReady, 'bazoka_blok', { priority: true, distanceScale: 1 });
      break;
    case 'explosion':
      playExplosion(rt, deps.ensureReady, deps.playVocal, 1.0, { priority: true, distanceScale: 1 });
      break;
    case 'crash':
      deps.playCrash(1.0);
      break;
    case 'letter':
      playEduChime(rt, deps.ensureReady, getLetterNoteFreq('A'));
      playSfxFromFolders(rt, deps.ensureReady, [buildLetterSfxKey('A', 'id'), buildLetterSfxKey('A', 'en')], {
        gain: 0.96,
        rateMin: 0.99,
        rateMax: 1.01,
        echoMix: 0.08,
      });
      break;
    default:
      deps.playVocal(kind, { priority: true, distanceScale: 1 });
      break;
  }
}
