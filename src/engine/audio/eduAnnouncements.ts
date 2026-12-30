import type { GlobalLangCode } from '../../sim/studioPro.ts';
import {
  buildBirthdayGenericFolders,
  buildColoredVehicleSequence,
  buildGarageSortSequence,
  buildQuizPromptSequence,
  buildRescueActFolders,
} from '../../sim/eduVoiceCatalog.ts';
import type { AudioRuntime } from './runtime.ts';
import { scheduleSpeechDuck } from './sandboxAndGains.ts';
import { playSfxFromFolders } from './sfxPlayback.ts';
import { playEduCue, playEduSequence, playGlobalSpeech, stopEduVoice } from './eduSpeech.ts';

export function playColoredVehicleVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  assetId: string,
  colorHex: string,
  fallbackPhrase: string,
  lang: GlobalLangCode = 'en',
): void {
  if (rt.muted) return;
  playEduSequence(rt, ensureReady, buildColoredVehicleSequence(lang, colorHex, assetId), {
    gapMs: 85,
    fallbackText: fallbackPhrase,
    lang,
    mode: 'clip',
  });
}

export function playGarageSortVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  _colorHexOrKey: string,
  _matched: boolean,
  fallbackPhrase: string,
  lang: GlobalLangCode = 'en',
): void {
  if (rt.muted) return;
  playEduSequence(rt, ensureReady, buildGarageSortSequence(lang === 'id' ? 'id' : 'en'), {
    gapMs: 95,
    fallbackText: fallbackPhrase,
    lang,
    mode: 'clip',
  });
}

export function playQuizPromptVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  kind: 'letter' | 'number' | 'shape' | 'animal',
  targetLabelOrAssetId: string,
  fallbackPrompt: string,
  lang: 'en' | 'id' = 'en',
): void {
  if (rt.muted) return;
  stopEduVoice(rt);
  playEduSequence(rt, ensureReady, buildQuizPromptSequence(lang, kind, targetLabelOrAssetId), {
    gapMs: 100,
    fallbackText: fallbackPrompt,
    lang,
    mode: 'hybrid',
  });
}

export function playQuizPraiseVoice(rt: AudioRuntime, ensureReady: () => boolean, lang: 'en' | 'id' = 'en'): void {
  if (rt.muted) return;
  const nowMs = performance.now();
  if (nowMs - rt.lastQuizPraiseAt < 900) return;
  rt.lastQuizPraiseAt = nowMs;
  stopEduVoice(rt);
  playEduCue(rt, ensureReady, [`edu/pujian_${lang}`, 'edu/pujian_en'], {
    fallbackText: lang === 'id' ? 'Hebat! Benar!' : 'Great job!',
    lang,
    mode: 'hybrid',
  });
}

export function playRescueActVoice(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  actIndex: number,
  fallbackLine: string,
  lang: GlobalLangCode = 'en',
): void {
  if (rt.muted) return;
  const act = (Math.max(1, Math.min(3, actIndex + 1)) as 1 | 2 | 3);
  const folders = lang === 'en' || lang === 'id' ? buildRescueActFolders(lang, act) : [];
  playEduCue(rt, ensureReady, folders, { fallbackText: fallbackLine, lang, mode: 'clip' });
}

export function playCtaVoice(rt: AudioRuntime, ensureReady: () => boolean, fallbackLine: string, lang: GlobalLangCode = 'en'): void {
  if (rt.muted) return;
  const folders = lang === 'en' || lang === 'id' ? [`edu/cta_short_${lang}`, 'edu/cta_short_en'] : [];
  playEduCue(rt, ensureReady, folders, { fallbackText: fallbackLine, lang, mode: 'clip' });
}

export function playBirthdayVoice(rt: AudioRuntime, ensureReady: () => boolean, bannerText: string, lang: GlobalLangCode = 'en'): void {
  if (rt.muted) return;
  const folders = lang === 'en' || lang === 'id' ? buildBirthdayGenericFolders(lang) : [];
  if (playSfxFromFolders(rt, ensureReady, folders, { gain: 0.94, rateMin: 0.98, rateMax: 1.02, echoMix: 0.12 })) {
    scheduleSpeechDuck(rt, 1600);
    return;
  }
  playGlobalSpeech(rt, bannerText, lang, 'hybrid');
}
