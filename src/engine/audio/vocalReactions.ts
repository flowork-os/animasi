import {
  VOCAL_FORMANT_PRESETS,
  pickVocalVariant,
  shouldTriggerCooldown,
  type VocalReactionKind,
} from '../../sim/battleVoices.ts';
import type { AudioChannel } from '../../sim/audioSandbox.ts';
import type { AudioRuntime } from './runtime.ts';
import { getDuckFactor, getChannelBus, isChannelAllowed } from './sandboxAndGains.ts';
import { getDriveCurve, getNoiseBuffer, sendEcho } from './dspPrimitives.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';

/**
 * Plays real WAV vocal reaction clips when available, falling back to a 3-formant
 * glottal synthesizer routed strictly through the sandboxed vocal/edu sub-bus.
 */
export function playVocalReaction(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  kind: VocalReactionKind | 'blast',
  opts?: { priority?: boolean; distanceScale?: number; seed?: number },
): void {
  const targetCh: AudioChannel = kind === 'animal' ? 'edu_quiz' : 'vocal_reaction';
  if (!isChannelAllowed(rt, targetCh)) return;
  if (kind !== 'animal' && (rt.vocalReactionsSuppressed || rt.eduCleanAudioMode)) return;
  if (!ensureReady() || !rt.ctx || !rt.masterGain) return;
  const now = rt.ctx.currentTime;
  const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
  if (distScale <= 0.08) return;
  const basePreset = VOCAL_FORMANT_PRESETS[kind === 'blast' ? 'rage' : kind];
  const lastAt = rt.lastVocalAtByKind[kind] ?? -99;
  const minGap = opts?.priority ? basePreset.cooldownSec * 1.1 : basePreset.cooldownSec * 1.8;
  if (!shouldTriggerCooldown(lastAt, now, minGap)) return;
  if (!opts?.priority && rt.activeVocalVoices >= 2) return;

  const reactionFolders =
    kind === 'blast'
      ? ['aksi/reaksi_ledakan', 'aksi/teriakan']
      : kind === 'animal'
        ? []
        : [kind];
  if (
    reactionFolders.length > 0 &&
    playSfxFromFolders(rt, ensureReady, reactionFolders, {
      gain: (kind === 'blast' || kind === 'rage' ? 0.92 : 0.86) * distScale,
      rateMin: kind === 'rage' ? 0.9 : 0.95,
      rateMax: kind === 'scream' || kind === 'yelp' ? 1.09 : 1.05,
      echoMix: kind === 'blast' || kind === 'scream' ? 0.24 : 0.16,
      isVocal: true,
    })
  ) {
    rt.lastVocalAtByKind[kind] = now;
    rt.lastScreamAt = now;
    return;
  }

  if (kind === 'blast') return;

  rt.lastVocalAtByKind[kind] = now;
  rt.lastScreamAt = now;
  rt.activeVocalVoices += 1;

  const seed = opts?.seed ?? (rt.vocalSeq += 1);
  const v = pickVocalVariant(kind, seed);
  const bus = getChannelBus(rt, targetCh);
  const voiceAtten = 1 / Math.sqrt(rt.activeVocalVoices);
  const vol = v.outputGain * rt.sfxVol * getDuckFactor(rt) * distScale * voiceAtten;
  const dur = v.durationSec;
  const midAt = now + dur * v.f0MidAt;
  const stopAt = now + dur + 0.04;

  const glottal = rt.ctx.createOscillator();
  glottal.type = kind === 'groan' ? 'sawtooth' : kind === 'animal' ? 'square' : 'sawtooth';
  glottal.frequency.setValueAtTime(v.f0Start, now);
  glottal.frequency.exponentialRampToValueAtTime(Math.max(40, v.f0Mid), midAt);
  glottal.frequency.exponentialRampToValueAtTime(Math.max(35, v.f0End), now + dur);

  const sub = rt.ctx.createOscillator();
  sub.type = 'triangle';
  sub.frequency.setValueAtTime(Math.max(30, v.f0Start * 0.5), now);
  sub.frequency.exponentialRampToValueAtTime(Math.max(24, v.f0Mid * 0.5), midAt);
  sub.frequency.exponentialRampToValueAtTime(Math.max(20, v.f0End * 0.5), now + dur);
  const subGain = rt.ctx.createGain();
  subGain.gain.value = v.subMix;

  const lfo = rt.ctx.createOscillator();
  lfo.frequency.value = v.vibratoHz;
  const lfoGain = rt.ctx.createGain();
  lfoGain.gain.value = v.vibratoDepthHz;
  lfo.connect(lfoGain);
  lfoGain.connect(glottal.frequency);
  lfoGain.connect(sub.frequency);

  const sourceBus = rt.ctx.createGain();
  sourceBus.gain.value = 1.0;
  glottal.connect(sourceBus);
  sub.connect(subGain);
  subGain.connect(sourceBus);

  const noiseBuf = getNoiseBuffer(rt);
  if (noiseBuf && v.breathMix > 0.02) {
    const breathSrc = rt.ctx.createBufferSource();
    breathSrc.buffer = noiseBuf;
    const bFilter = rt.ctx.createBiquadFilter();
    bFilter.type = 'bandpass';
    bFilter.frequency.setValueAtTime(v.breathCenterHz * v.formantScale, now);
    bFilter.Q.value = 1.2;
    const bGain = rt.ctx.createGain();
    bGain.gain.value = v.breathMix;
    breathSrc.connect(bFilter);
    bFilter.connect(bGain);
    bGain.connect(sourceBus);
    const offset = Math.random() * Math.max(0, noiseBuf.duration - dur - 0.05);
    breathSrc.start(now, offset, dur + 0.04);
  }

  const shaper = rt.ctx.createWaveShaper();
  shaper.curve = getDriveCurve(rt, v.driveAmount);
  shaper.oversample = '2x';
  sourceBus.connect(shaper);

  const outEnv = rt.ctx.createGain();
  outEnv.gain.setValueAtTime(0.001, now);
  outEnv.gain.linearRampToValueAtTime(vol, now + Math.min(0.035, dur * 0.08));
  outEnv.gain.setValueAtTime(vol * 0.92, now + dur * 0.55);
  outEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

  for (const f of v.formants) {
    const bp = rt.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(Math.max(120, f.startHz), now);
    bp.frequency.exponentialRampToValueAtTime(Math.max(120, f.midHz), midAt);
    bp.frequency.exponentialRampToValueAtTime(Math.max(120, f.endHz), now + dur);
    bp.Q.value = f.q;
    const fg = rt.ctx.createGain();
    fg.gain.value = f.gain * 0.85;
    shaper.connect(bp);
    bp.connect(fg);
    fg.connect(outEnv);
  }

  outEnv.connect(bus);
  const echoSend = sendEcho(rt, outEnv, v.echoMix);

  let releasedSynthVocal = false;
  const releaseSynthVocal = () => {
    if (releasedSynthVocal) return;
    releasedSynthVocal = true;
    rt.activeVocalVoices = Math.max(0, rt.activeVocalVoices - 1);
    try {
      outEnv.disconnect();
      echoSend?.disconnect();
    } catch {
      // already disconnected
    }
  };
  glottal.onended = releaseSynthVocal;
  if (typeof window !== 'undefined') {
    window.setTimeout(releaseSynthVocal, Math.max(500, Math.round((dur + 0.35) * 1000)));
  }
  try {
    glottal.start(now);
    sub.start(now);
    lfo.start(now);
    glottal.stop(stopAt);
    sub.stop(stopAt);
    lfo.stop(stopAt);
  } catch {
    releaseSynthVocal();
  }
}
