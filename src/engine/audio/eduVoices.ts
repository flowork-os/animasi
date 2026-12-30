import { getLetterNoteFreq, getShapeDef, getShapeNoteFreq, normalizeShapeKind } from '../../sim/pluggable.ts';
import { getAnimalEduInfo, getNumberNoteFreq, getNumberWordEn, getNumberWordId, normalizeNumberValue } from '../../sim/edu.ts';
import { GLOBAL_LANGUAGES, getPhonicsInfo, type GlobalLangCode } from '../../sim/studioPro.ts';
import { buildAnimalSfxKey, buildLetterSfxKey, buildNumberSfxKey, buildShapeSfxKey } from '../../sim/sfxLibrary.ts';
import { toClipLang } from '../../sim/eduVoiceCatalog.ts';
import type { VocalReactionKind } from '../../sim/battleVoices.ts';
import type { AudioRuntime } from './runtime.ts';
import { formatLetterTtsText, formatWordTtsText } from './helpers.ts';
import { getChimeDuckFactor } from './sandboxAndGains.ts';
import { playEduChime, sendEcho } from './dspPrimitives.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';
import { playEduCue, playGlobalSpeech, speakEdu } from './eduSpeech.ts';

export function playLetterVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  rawLetter: string,
  lang: 'en' | 'id' = 'en',
): void {
  if (rt.muted) return;
  const nowMs = performance.now();
  if (nowMs - rt.lastLetterVoiceAt < 110) return;
  rt.lastLetterVoiceAt = nowMs;
  ensureReady();
  const spokenLetter = formatLetterTtsText(rawLetter);
  playEduChime(rt, ensureReady, getLetterNoteFreq(spokenLetter), 0.28);
  playEduCue(rt, ensureReady, [buildLetterSfxKey(spokenLetter, lang), buildLetterSfxKey(spokenLetter, 'en')], {
    fallbackText: spokenLetter,
    lang,
    mode: 'hybrid',
    gain: 1.35,
    echoMix: 0.04,
  });
}

export function playWordVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  word: string,
  lang: 'en' | 'id' = 'en',
): void {
  if (rt.muted) return;
  const spokenWord = formatWordTtsText(word);
  if (!spokenWord) return;
  const ready = ensureReady();
  if (ready && rt.ctx && rt.masterGain) {
    const bus = rt.sfxGainNode ?? rt.masterGain;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((f, idx) => {
      if (!rt.ctx || !rt.masterGain) return;
      const t = rt.ctx.currentTime + idx * 0.08;
      const osc = rt.ctx.createOscillator();
      const over = rt.ctx.createOscillator();
      const gain = rt.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      over.type = 'sine';
      over.frequency.setValueAtTime(f * 2, t);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.16 * rt.sfxVol * getChimeDuckFactor(rt), t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
      osc.connect(gain);
      over.connect(gain);
      gain.connect(bus);
      sendEcho(rt, gain, 0.22);
      osc.start(t);
      over.start(t);
      osc.stop(t + 0.5);
      over.stop(t + 0.5);
    });
    const speak = () => speakEdu(rt, spokenWord, lang, 'tts-only', { rate: 0.84, pitch: 1.04, minDuckMs: 1800, allowEvenIfNoTts: true });
    if (typeof window !== 'undefined') window.setTimeout(speak, 120);
    else speak();
    return;
  }
  speakEdu(rt, spokenWord, lang, 'tts-only', { rate: 0.84, pitch: 1.04, minDuckMs: 1800, allowEvenIfNoTts: true });
}

export function playShapeVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  rawShape: string,
  lang: 'en' | 'id' = 'en',
): void {
  if (rt.muted) return;
  const nowMs = performance.now();
  if (nowMs - rt.lastLetterVoiceAt < 260) return;
  rt.lastLetterVoiceAt = nowMs;
  const shapeDef = getShapeDef(rawShape);
  const label = lang === 'id' ? shapeDef.labelId : shapeDef.labelEn;
  const shapeId = normalizeShapeKind(rawShape);
  playEduChime(rt, ensureReady, getShapeNoteFreq(rawShape));
  playEduCue(rt, ensureReady, [buildShapeSfxKey(shapeId, lang), buildShapeSfxKey(shapeId, 'en')], {
    fallbackText: label,
    lang,
    mode: 'hybrid',
    gain: 1.32,
    echoMix: 0.05,
  });
}

export function playNumberVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  rawNum: string | number,
  lang: GlobalLangCode = 'en',
  opts?: { skipChime?: boolean },
): void {
  if (rt.muted) return;
  const nowMs = performance.now();
  if (nowMs - rt.lastLetterVoiceAt < 260) return;
  rt.lastLetterVoiceAt = nowMs;
  const n = normalizeNumberValue(rawNum);
  if (!opts?.skipChime) playEduChime(rt, ensureReady, getNumberNoteFreq(n));
  const clipLang = toClipLang(lang);
  const fallbackWord =
    lang === 'id'
      ? getNumberWordId(n)
      : lang === 'en'
        ? getNumberWordEn(n)
        : (GLOBAL_LANGUAGES[lang]?.numberWords[n - 1] ?? getNumberWordEn(n));
  playEduCue(rt, ensureReady, lang === 'en' || lang === 'id' ? [buildNumberSfxKey(n, clipLang), buildNumberSfxKey(n, 'en')] : [], {
    fallbackText: fallbackWord,
    lang,
    mode: 'hybrid',
    gain: 1.35,
    echoMix: 0.05,
  });
}

export function playAnimalVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  playVocal: (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number }) => void,
  assetId: string,
  lang: 'en' | 'id' = 'en',
): void {
  if (rt.muted) return;
  const info = getAnimalEduInfo(assetId);
  if (!info) {
    if (playSfxFromFolders(rt, ensureReady, [`edu/hewan_${lang}/${assetId.toLowerCase()}`, buildAnimalSfxKey(assetId)], { gain: 1.32, echoMix: 0.08, isEduVoice: true })) return;
    playVocal('animal', { priority: true });
    return;
  }
  playEduChime(rt, ensureReady, info.pitchHz * 1.5);
  if (playSfxFromFolders(rt, ensureReady, [`edu/hewan_${lang}/${info.assetId.toLowerCase()}`, buildAnimalSfxKey(info.assetId)], { gain: 1.32, rateMin: 0.98, rateMax: 1.02, echoMix: 0.06, isEduVoice: true })) {
    return;
  }
  playVocal('animal', { priority: true, distanceScale: 0.78 });
  speakEdu(rt, lang === 'id' ? info.voiceLineId : info.voiceLineEn, lang, 'hybrid');
}

export function playPhonicsVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  rawLetter: string,
  langCode: GlobalLangCode = 'en',
): void {
  if (rt.muted) return;
  const nowMs = performance.now();
  if (nowMs - rt.lastLetterVoiceAt < 300) return;
  rt.lastLetterVoiceAt = nowMs;
  const info = getPhonicsInfo(rawLetter);
  playEduChime(rt, ensureReady, getLetterNoteFreq(info.letter));
  if (
    playSfxFromFolders(rt, ensureReady, [`edu/phonics_en/${info.letter}`, buildLetterSfxKey(info.letter, 'en')], {
      gain: 1.35,
      rateMin: 0.98,
      rateMax: 1.02,
      echoMix: 0.05,
      isEduVoice: true,
    })
  ) {
    return;
  }
  playGlobalSpeech(rt, info.speechLine, langCode === 'id' ? 'en' : langCode);
}
