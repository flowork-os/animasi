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
import { speakEdu } from './eduSpeech.ts';
import { playEntitySlotAudio, playSfxFromFolders } from './sfxPlayback.ts';
import { playVehiclePulse } from './vehiclePulse.ts';

interface GuessSoundAudioDeps {
  ensureReady: () => boolean;
  tickStep: (assetId: string, speedAbs: number, maxSpeed: number, clockSec: number, channel?: AudioChannel) => void;
  playSiren: (kind: 'police_car' | 'fire_truck' | 'ambulance', intensity: number, channel?: AudioChannel) => void;
}

function playSynthOrStepClue(rt: AudioRuntime, deps: GuessSoundAudioDeps, assetId: string): void {
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !deps.ensureReady() || !rt.ctx || !rt.masterGain) return;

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
  deps: GuessSoundAudioDeps,
  assetId: string,
  opts?: { skipStop?: boolean },
): void {
  if (!opts?.skipStop) stopGuessSoundAudio(rt);
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !deps.ensureReady() || !rt.ctx || !rt.masterGain) {
    return;
  }
  const slotOpts = { gain: 1.0, rate: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
  const folder = resolveRealSfxFolder(assetId);
  const animalFolder = buildAnimalSfxKey(assetId);
  const fOpts = { gain: 1.0, rateMin: 1.0, rateMax: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };

  const tryFolderOrSynth = () => {
    if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
    if (playSfxFromFolders(rt, deps.ensureReady, [folder, animalFolder], fOpts)) return;
    playSynthOrStepClue(rt, deps, assetId);
  };

  if (hasEntityBundle(assetId)) {
    if (playEntitySlotAudio(rt, deps.ensureReady, assetId, 'clue', slotOpts)) return;
    if (rt.sfxLoadPromise && getEntityAudioUrl(assetId, 'clue')) {
      void rt.sfxLoadPromise.then(() => {
        if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
          if (!playEntitySlotAudio(rt, deps.ensureReady, assetId, 'clue', slotOpts)) {
            tryFolderOrSynth();
          }
        }
      });
      return;
    }
  }
  if (playSfxFromFolders(rt, deps.ensureReady, [folder, animalFolder], fOpts)) return;
  if (rt.sfxLoadPromise) {
    void rt.sfxLoadPromise.then(() => {
      if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
        tryFolderOrSynth();
      }
    });
    return;
  }
  playSynthOrStepClue(rt, deps, assetId);
}

export function playGuessSoundReveal(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  playQuizSuccess: (opts?: { skipPraise?: boolean }) => void,
  assetId: string,
  lang: 'en' | 'id' = 'id',
  revealMeta?: { label?: string; kind?: 'animal' | 'vehicle' },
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
  const speakPraise = () => {
    if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
    const cleanLabel = revealMeta?.label?.trim();
    if (cleanLabel && !rt.ttsSuppressed && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      const phrase =
        lang === 'en'
          ? `Great job! That sound is ${cleanLabel}!`
          : `Hebat! Ini suara ${cleanLabel}!`;
      speakEdu(rt, phrase, lang, 'hybrid', {
        rate: 0.94,
        pitch: 1.08,
        minDuckMs: 1400,
        allowEvenIfNoTts: true,
      });
      return;
    }
    playSfxFromFolders(rt, ensureReady, [praiseFolder], { gain: 0.88, echoMix: 0.12, isEduVoice: true, channel: 'edu_quiz' });
  };
  scheduleScopedTimer(
    rt,
    'edu_quiz',
    () => {
      if (creature) {
        const hasBundleVoice = hasEntityBundle(assetId) && Boolean(getEntityAudioUrl(assetId, 'voice'));
        if (!creature.hasVoiceClip || hasBundleVoice) {
          playCreatureVoice(rt, ensureReady, assetId);
          scheduleScopedTimer(rt, 'edu_quiz', speakPraise, 1350);
          return;
        }
      }
      if (hasEntityBundle(assetId) && getEntityAudioUrl(assetId, 'clue')) {
        const slotOpts = { gain: 0.96, rate: 1.0, echoMix: 0, isEduVoice: true, channel: 'edu_quiz' as AudioChannel };
        if (playEntitySlotAudio(rt, ensureReady, assetId, 'clue', slotOpts)) {
          scheduleScopedTimer(rt, 'edu_quiz', speakPraise, 1150);
          return;
        }
      }
      if (!clipFolder || !playSfxFromFolders(rt, ensureReady, [clipFolder], { gain: 0.95, echoMix: 0.08, isEduVoice: true, channel: 'edu_quiz' })) {
        speakPraise();
        return;
      }
      scheduleScopedTimer(rt, 'edu_quiz', speakPraise, 900);
    },
    260,
  );
}

export function playGuessSoundPrompt(
  rt: AudioRuntime,
  lang: 'en' | 'id' = 'id',
): void {
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
  const promptText = lang === 'en' ? 'What sound is this?' : 'Suara apakah ini?';
  speakEdu(rt, promptText, lang, 'hybrid', {
    rate: 0.94,
    pitch: 1.08,
    minDuckMs: 1200,
    allowEvenIfNoTts: true,
  });
}

export function playBlackboxMysterySound(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  intensity = 1,
): void {
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz') || !ensureReady() || !rt.ctx || !rt.masterGain) {
    return;
  }
  const now = rt.ctx.currentTime;
  const bus = getChannelBus(rt, 'edu_quiz');
  const vol = Math.min(1, Math.max(0.25, intensity)) * Math.max(0.55, rt.sfxVol) * getChimeDuckFactor(rt);

  // Deep pulsing mystery box rumble / thump
  const subOsc = rt.ctx.createOscillator();
  const subGain = rt.ctx.createGain();
  subOsc.type = 'triangle';
  subOsc.frequency.setValueAtTime(108, now);
  subOsc.frequency.exponentialRampToValueAtTime(42, now + 0.34);
  subGain.gain.setValueAtTime(0.001, now);
  subGain.gain.linearRampToValueAtTime(0.28 * vol, now + 0.03);
  subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
  subOsc.connect(subGain);
  subGain.connect(bus);
  subOsc.start(now);
  subOsc.stop(now + 0.42);

  // Soft sonar/mystery knock ping
  const pingOsc = rt.ctx.createOscillator();
  const pingGain = rt.ctx.createGain();
  pingOsc.type = 'sine';
  pingOsc.frequency.setValueAtTime(520, now + 0.06);
  pingOsc.frequency.exponentialRampToValueAtTime(310, now + 0.32);
  pingGain.gain.setValueAtTime(0.001, now + 0.06);
  pingGain.gain.linearRampToValueAtTime(0.14 * vol, now + 0.09);
  pingGain.gain.exponentialRampToValueAtTime(0.001, now + 0.36);
  pingOsc.connect(pingGain);
  pingGain.connect(bus);
  pingOsc.start(now + 0.06);
  pingOsc.stop(now + 0.4);
}

export function playGuessSoundPromptThenClue(
  rt: AudioRuntime,
  deps: GuessSoundAudioDeps,
  assetId: string,
  lang: 'en' | 'id' = 'id',
): void {
  stopGuessSoundAudio(rt);
  if (rt.muted || !isChannelAllowed(rt, 'edu_quiz')) return;
  playBlackboxMysterySound(rt, deps.ensureReady, 1.0);
  playGuessSoundPrompt(rt, lang);
  scheduleScopedTimer(
    rt,
    'edu_quiz',
    () => {
      if (!rt.muted && isChannelAllowed(rt, 'edu_quiz')) {
        playGuessSoundClue(rt, deps, assetId, { skipStop: true });
      }
    },
    1050,
  );
}

export function playEduCta(_rt: AudioRuntime, _ensureReady: () => boolean, _lang: 'en' | 'id' = 'id'): void {
  // Intentionally disabled: no subscribe / comment-your-name CTA voice
}
