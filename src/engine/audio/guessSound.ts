import { buildAnimalSfxKey } from '../../sim/sfxLibrary.ts';
import {
  computeVehicleAudioParams,
  resolveStepSoundProfile,
  resolveVehicleMovementSound,
} from '../../sim/movementSounds.ts';
import { resolveCreatureSoundProfile } from '../../sim/animalSoundSynth.ts';
import type { AudioChannel } from '../../sim/audioSandbox.ts';
import { getEntityAudioUrl, hasEntityBundle } from '../../entities/loader.ts';
import type { AudioRuntime } from './runtime.ts';
import { resolveRealSfxFolder } from './helpers.ts';
import {
  clearChannelTimers,
  getChimeDuckFactor,
  getChannelBus,
  isChannelAllowed,
  scheduleScopedTimer,
  stopGuessSoundAudio,
} from './sandboxAndGains.ts';
import { playEntitySlotAudio, playSfxFromFolders } from './sfxPlayback.ts';
import { playVehiclePulse } from './vehiclePulse.ts';

export function playCreatureVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  assetId: string,
): boolean {
  const profile = resolveCreatureSoundProfile(assetId);
  if (!profile) return false;
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !ensureReady() || !rt.ctx || !rt.masterGain) {
    return false;
  }
  const slotOpts = { gain: 1.0, rate: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
  if (hasEntityBundle(assetId)) {
    if (playEntitySlotAudio(rt, ensureReady, assetId, 'voice', slotOpts)) return true;
    if (rt.sfxLoadPromise && getEntityAudioUrl(assetId, 'voice')) {
      void rt.sfxLoadPromise.then(() => {
        if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
          playEntitySlotAudio(rt, ensureReady, assetId, 'voice', slotOpts);
        }
      });
      return true;
    }
    return false;
  }
  const folder = resolveRealSfxFolder(assetId);
  const fOpts = { gain: 1.0, rateMin: 1.0, rateMax: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
  if (playSfxFromFolders(rt, ensureReady, [folder], fOpts)) return true;
  if (rt.sfxLoadPromise) {
    void rt.sfxLoadPromise.then(() => {
      if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
        playSfxFromFolders(rt, ensureReady, [folder], fOpts);
      }
    });
    return true;
  }
  return false;
}

export function playGuessSoundClue(
  rt: AudioRuntime,
  deps: {
    ensureReady: () => boolean;
    tickStep: (assetId: string, speedAbs: number, maxSpeed: number, clockSec: number, channel?: AudioChannel) => void;
    playSiren: (kind: 'police_car' | 'fire_truck' | 'ambulance', intensity: number, channel?: AudioChannel) => void;
  },
  assetId: string,
): void {
  stopGuessSoundAudio(rt);
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !deps.ensureReady() || !rt.ctx || !rt.masterGain) {
    return;
  }
  const slotOpts = { gain: 1.0, rate: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
  const playFallbackClue = () => {
    if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !deps.ensureReady() || !rt.ctx || !rt.masterGain) return;
    const folder = resolveRealSfxFolder(assetId);
    const fOpts = { gain: 1.0, rateMin: 1.0, rateMax: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
    if (playSfxFromFolders(rt, deps.ensureReady, [folder], fOpts)) return;
    const stepProfile = resolveStepSoundProfile(assetId);
    if (stepProfile) {
      for (let i = 0; i < 4; i++) {
        scheduleScopedTimer(
          rt,
          'edu_quiz',
          () => deps.tickStep(assetId, 8, 10, performance.now() / 1000 + i * 0.01, 'edu_quiz'),
          i * Math.max(150, Math.min(340, Math.round(stepProfile.baseIntervalSec * 650))),
        );
      }
      return;
    }
    const vProfile = resolveVehicleMovementSound(assetId, 'sedan');
    if (vProfile.sirenKind && vProfile.sirenKind !== 'none') {
      const mappedSiren: 'police_car' | 'ambulance' | 'fire_truck' =
        vProfile.sirenKind === 'police' ? 'police_car' : vProfile.sirenKind === 'fire' ? 'fire_truck' : 'ambulance';
      deps.playSiren(mappedSiren, 1.0, 'edu_quiz');
      scheduleScopedTimer(rt, 'edu_quiz', () => deps.playSiren(mappedSiren, 0.96, 'edu_quiz'), 720);
      return;
    }
    const now = rt.ctx.currentTime;
    const bus = getChannelBus(rt, 'edu_quiz');
    const p = computeVehicleAudioParams(vProfile, 12, 18);
    const osc = rt.ctx.createOscillator();
    const sub = rt.ctx.createOscillator();
    const filt = rt.ctx.createBiquadFilter();
    const g = rt.ctx.createGain();
    osc.type = vProfile.oscType;
    sub.type = vProfile.subOscType;
    osc.frequency.setValueAtTime(vProfile.baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(p.freq * 1.15, now + 0.55);
    osc.frequency.exponentialRampToValueAtTime(vProfile.baseFreq * 1.1, now + 1.25);
    sub.frequency.setValueAtTime(vProfile.baseFreq * vProfile.subRatio, now);
    sub.frequency.exponentialRampToValueAtTime(p.subFreq * 1.15, now + 0.55);
    filt.type = 'lowpass';
    filt.frequency.setValueAtTime(p.filterFreq * 1.2, now);
    filt.Q.value = vProfile.filterQ;
    const peak = Math.min(0.28, 0.22 * vProfile.gainScale) * rt.sfxVol * getChimeDuckFactor(rt);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.08);
    g.gain.setValueAtTime(peak * 0.9, now + 0.95);
    g.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
    osc.connect(filt);
    sub.connect(filt);
    filt.connect(g);
    g.connect(bus);
    osc.start(now);
    sub.start(now);
    osc.stop(now + 1.36);
    sub.stop(now + 1.36);
  };

  if (hasEntityBundle(assetId)) {
    if (playEntitySlotAudio(rt, deps.ensureReady, assetId, 'clue', slotOpts)) return;
    if (rt.sfxLoadPromise && getEntityAudioUrl(assetId, 'clue')) {
      void rt.sfxLoadPromise.then(() => {
        if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
          if (!playEntitySlotAudio(rt, deps.ensureReady, assetId, 'clue', slotOpts)) {
            playFallbackClue();
          }
        }
      });
      return;
    }
    // No clue URL or load promise available — fall through to real SFX / synth!
  }
  const folder = resolveRealSfxFolder(assetId);
  const fOpts = { gain: 1.0, rateMin: 1.0, rateMax: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
  if (playSfxFromFolders(rt, deps.ensureReady, [folder], fOpts)) return;
  if (rt.sfxLoadPromise) {
    void rt.sfxLoadPromise.then(() => {
      if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
        if (!playSfxFromFolders(rt, deps.ensureReady, [folder], fOpts)) {
          playFallbackClue();
        }
      }
    });
    return;
  }

  const stepProfile = resolveStepSoundProfile(assetId);
  if (stepProfile) {
    for (let i = 0; i < 4; i++) {
      scheduleScopedTimer(
        rt,
        'edu_quiz',
        () => deps.tickStep(assetId, 8, 10, performance.now() / 1000 + i * 0.01, 'edu_quiz'),
        i * Math.max(150, Math.min(340, Math.round(stepProfile.baseIntervalSec * 650))),
      );
    }
    return;
  }

  const vProfile = resolveVehicleMovementSound(assetId, 'sedan');
  if (vProfile.sirenKind && vProfile.sirenKind !== 'none') {
    const mappedSiren: 'police_car' | 'ambulance' | 'fire_truck' =
      vProfile.sirenKind === 'police' ? 'police_car' : vProfile.sirenKind === 'fire' ? 'fire_truck' : 'ambulance';
    deps.playSiren(mappedSiren, 1.0, 'edu_quiz');
    scheduleScopedTimer(rt, 'edu_quiz', () => deps.playSiren(mappedSiren, 0.96, 'edu_quiz'), 720);
    return;
  }

  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, 'edu_quiz');
  const p = computeVehicleAudioParams(vProfile, 12, 18);
  const osc = rt.ctx.createOscillator();
  const sub = rt.ctx.createOscillator();
  const filt = rt.ctx.createBiquadFilter();
  const g = rt.ctx.createGain();
  osc.type = vProfile.oscType;
  sub.type = vProfile.subOscType;
  osc.frequency.setValueAtTime(vProfile.baseFreq, now);
  osc.frequency.exponentialRampToValueAtTime(p.freq * 1.15, now + 0.55);
  osc.frequency.exponentialRampToValueAtTime(vProfile.baseFreq * 1.1, now + 1.25);
  sub.frequency.setValueAtTime(vProfile.baseFreq * vProfile.subRatio, now);
  sub.frequency.exponentialRampToValueAtTime(p.subFreq * 1.15, now + 0.55);
  filt.type = 'lowpass';
  filt.frequency.setValueAtTime(p.filterFreq * 1.2, now);
  filt.Q.value = vProfile.filterQ;
  const peak = Math.min(0.28, 0.22 * vProfile.gainScale) * rt.sfxVol * getChimeDuckFactor(rt);
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime(peak, now + 0.08);
  g.gain.setValueAtTime(peak * 0.9, now + 0.95);
  g.gain.exponentialRampToValueAtTime(0.001, now + 1.32);
  osc.connect(filt);
  sub.connect(filt);
  filt.connect(g);
  g.connect(bus);
  osc.start(now);
  sub.start(now);
  osc.stop(now + 1.36);
  sub.stop(now + 1.36);

  if (p.whineGain > 0.001) {
    const wOsc = rt.ctx.createOscillator();
    const wG = rt.ctx.createGain();
    wOsc.type = 'sine';
    wOsc.frequency.setValueAtTime(vProfile.whineFreqBase ?? 320, now);
    wOsc.frequency.exponentialRampToValueAtTime(p.whineFreq * 1.1, now + 0.65);
    wG.gain.setValueAtTime(0.001, now);
    wG.gain.linearRampToValueAtTime(Math.min(0.14, p.whineGain * 0.5) * rt.sfxVol, now + 0.1);
    wG.gain.exponentialRampToValueAtTime(0.001, now + 1.28);
    wOsc.connect(wG);
    wG.connect(bus);
    wOsc.start(now);
    wOsc.stop(now + 1.32);
  }

  if (vProfile.pulseKind !== 'none' && vProfile.pulseKind !== 'air_brake') {
    const count = vProfile.pulseKind === 'boat_wake' ? 2 : 5;
    const stepMs = vProfile.pulseKind === 'boat_wake' ? 420 : 190;
    for (let i = 0; i < count; i++) {
      scheduleScopedTimer(
        rt,
        'edu_quiz',
        () => playVehiclePulse(rt, vProfile.pulseKind, 0.85, assetId, 'edu_quiz'),
        i * stepMs,
      );
    }
  }
}

export function playGuessSoundReveal(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  playQuizSuccess: (opts?: { skipPraise?: boolean }) => void,
  assetId: string,
  lang: 'en' | 'id' = 'id',
): void {
  clearChannelTimers(rt, 'edu_quiz');
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
  playQuizSuccess({ skipPraise: true });
  const creature = resolveCreatureSoundProfile(assetId);
  const clipFolder = creature?.hasVoiceClip
    ? buildAnimalSfxKey(assetId)
    : creature
      ? null
      : `edu/kendaraan_${lang}/${assetId}`;
  const praiseFolder = lang === 'en' ? 'edu/pujian_en' : 'edu/pujian_id';
  scheduleScopedTimer(
    rt,
    'edu_quiz',
    () => {
      if (creature && !creature.hasVoiceClip) {
        playCreatureVoice(rt, ensureReady, assetId);
        scheduleScopedTimer(
          rt,
          'edu_quiz',
          () => playSfxFromFolders(rt, ensureReady, [praiseFolder], { gain: 0.86, echoMix: 0.12, isEduVoice: true }),
          1650,
        );
        return;
      }
      if (!clipFolder || !playSfxFromFolders(rt, ensureReady, [clipFolder], { gain: 0.95, echoMix: 0.08, isEduVoice: true })) {
        playSfxFromFolders(rt, ensureReady, [praiseFolder], { gain: 0.9, echoMix: 0.12, isEduVoice: true });
        return;
      }
      scheduleScopedTimer(
        rt,
        'edu_quiz',
        () => playSfxFromFolders(rt, ensureReady, [praiseFolder], { gain: 0.86, echoMix: 0.12, isEduVoice: true }),
        900,
      );
    },
    260,
  );
}

export function playEduCta(rt: AudioRuntime, ensureReady: () => boolean, lang: 'en' | 'id' = 'id'): void {
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
  const folder = lang === 'en' ? 'edu/cta_short_en' : 'edu/cta_short_id';
  playSfxFromFolders(rt, ensureReady, [folder], { gain: 0.95, echoMix: 0.08, isEduVoice: true });
}
