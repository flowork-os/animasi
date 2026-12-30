import { GLOBAL_LANGUAGES, type GlobalLangCode } from '../../sim/studioPro.ts';
import {
  shouldAllowTtsFallback,
  type EduSequenceStep,
  type EduVoiceMode,
} from '../../sim/eduVoiceCatalog.ts';
import type { AudioRuntime } from './runtime.ts';
import { applyMusicDuckVolume, scheduleSpeechDuck } from './sandboxAndGains.ts';
import { playSfxFromFolders, resolveSfxBuffer, scheduleBufferAt } from './sfxPlayback.ts';

export function cancelActiveTts(rt: AudioRuntime): void {
  rt.ttsSpeakSeq += 1;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // ignore speech synthesis cancellation errors
    }
  }
  rt.speechDuckUntil = 0;
  applyMusicDuckVolume(rt);
}

export function stopEduVoice(rt: AudioRuntime): void {
  cancelActiveTts(rt);
  for (const node of Array.from(rt.activeEduVoiceNodes)) {
    rt.activeEduVoiceNodes.delete(node);
    try {
      node.stop();
      node.disconnect();
    } catch {
      // already stopped
    }
  }
}

export function canUseTts(rt: AudioRuntime, mode: EduVoiceMode = 'clip'): boolean {
  return shouldAllowTtsFallback({
    mode,
    ttsSuppressed: rt.ttsSuppressed,
    safeRecordNoTts: rt.safeRecordNoTts,
  });
}

export function speakEdu(
  rt: AudioRuntime,
  text: string,
  lang: 'en' | 'id' = 'en',
  mode: EduVoiceMode = 'clip',
  opts?: { rate?: number; pitch?: number; minDuckMs?: number; allowEvenIfNoTts?: boolean },
): void {
  if (rt.ttsSuppressed) return;
  if (!opts?.allowEvenIfNoTts && !canUseTts(rt, mode)) return;
  const estMs = Math.max(opts?.minDuckMs ?? 1350, Math.min(3800, 1000 + text.length * 110));
  scheduleSpeechDuck(rt, estMs);
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  const seq = ++rt.ttsSpeakSeq;
  const dispatchSpeak = () => {
    if (rt.muted || rt.ttsSuppressed || seq !== rt.ttsSpeakSeq) return;
    try {
      const synth = window.speechSynthesis;
      if (synth.paused) synth.resume();
      const utter = new SpeechSynthesisUtterance(text);
      const voices = synth.getVoices();
      const preferNatural = (pool: SpeechSynthesisVoice[]) =>
        pool.find((v) => /google|natural|neural|samantha|microsoft/i.test(v.name)) ?? pool[0];
      if (lang === 'id') {
        const idVoice = preferNatural(voices.filter((v) => /^id\b/i.test(v.lang)));
        if (idVoice) {
          utter.voice = idVoice;
          utter.lang = idVoice.lang;
        } else {
          utter.lang = 'id-ID';
        }
      } else {
        const enUsVoices = voices.filter((v) => /^en-US\b/i.test(v.lang));
        const enVoice = preferNatural(enUsVoices.length > 0 ? enUsVoices : voices.filter((v) => /^en\b/i.test(v.lang)));
        if (enVoice) {
          utter.voice = enVoice;
          utter.lang = enVoice.lang;
        } else {
          utter.lang = 'en-US';
        }
      }
      utter.volume = rt.muted ? 0 : 1.0;
      utter.rate = opts?.rate ?? (text.length > 1 ? 0.85 : 0.78);
      utter.pitch = opts?.pitch ?? 1.04;
      utter.onend = () => {
        if (seq === rt.ttsSpeakSeq) {
          rt.speechDuckUntil = 0;
          applyMusicDuckVolume(rt);
        }
      };
      utter.onerror = () => {
        if (seq === rt.ttsSpeakSeq) {
          rt.speechDuckUntil = 0;
          applyMusicDuckVolume(rt);
        }
      };
      synth.speak(utter);
    } catch {
      // Ignore TTS failure in headless/restricted browsers
    }
  };
  try {
    const synth = window.speechSynthesis;
    if (synth.speaking || synth.pending) {
      synth.cancel();
      window.setTimeout(dispatchSpeak, 35);
    } else {
      dispatchSpeak();
    }
  } catch {
    dispatchSpeak();
  }
}

export function playGlobalSpeech(
  rt: AudioRuntime,
  text: string,
  langCode: GlobalLangCode = 'en',
  mode: EduVoiceMode = 'clip',
): void {
  if (rt.muted || !canUseTts(rt, mode) || !text.trim()) return;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    const synth = window.speechSynthesis;
    synth.cancel();
    scheduleSpeechDuck(rt, 2600);
    const targetBcp = GLOBAL_LANGUAGES[langCode]?.bcp47 ?? 'en-US';
    const prefix = targetBcp.split('-')[0].toLowerCase();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = synth.getVoices();
    const exact = voices.find((v) => v.lang.toLowerCase() === targetBcp.toLowerCase());
    const matched = exact ?? voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
    if (matched) {
      utter.voice = matched;
      utter.lang = matched.lang;
    } else {
      utter.lang = targetBcp;
    }
    utter.volume = rt.muted ? 0 : 1.0;
    utter.rate = 0.94;
    utter.pitch = 1.08;
    utter.onend = () => {
      rt.speechDuckUntil = 0;
      applyMusicDuckVolume(rt);
    };
    utter.onerror = () => {
      rt.speechDuckUntil = 0;
      applyMusicDuckVolume(rt);
    };
    synth.speak(utter);
  } catch {
    // ignore restricted TTS environments
  }
}

export function playEduCue(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  folders: readonly string[],
  opts: {
    fallbackText?: string;
    lang?: GlobalLangCode;
    mode?: EduVoiceMode;
    gain?: number;
    echoMix?: number;
  } = {},
): boolean {
  if (rt.muted) return false;
  if (
    playSfxFromFolders(rt, ensureReady, folders, {
      gain: opts.gain ?? 1.3,
      rateMin: 0.98,
      rateMax: 1.02,
      echoMix: opts.echoMix ?? 0.05,
      isEduVoice: true,
    })
  ) {
    scheduleSpeechDuck(rt, 1100);
    return true;
  }
  if (rt.sfxLoadPromise && folders.length > 0) {
    void rt.sfxLoadPromise.then(() => {
      if (rt.muted) return;
      if (
        playSfxFromFolders(rt, ensureReady, folders, {
          gain: opts.gain ?? 1.3,
          rateMin: 0.98,
          rateMax: 1.02,
          echoMix: opts.echoMix ?? 0.05,
          isEduVoice: true,
        })
      ) {
        scheduleSpeechDuck(rt, 1100);
      } else if (opts.fallbackText && canUseTts(rt, opts.mode ?? 'hybrid')) {
        const lang = opts.lang ?? 'en';
        const mode = opts.mode ?? 'hybrid';
        if (lang === 'en' || lang === 'id') speakEdu(rt, opts.fallbackText, lang, mode);
        else playGlobalSpeech(rt, opts.fallbackText, lang, mode);
      }
    });
    return true;
  }
  if (opts.fallbackText && canUseTts(rt, opts.mode ?? 'clip')) {
    const lang = opts.lang ?? 'en';
    const mode = opts.mode ?? 'clip';
    if (lang === 'en' || lang === 'id') {
      speakEdu(rt, opts.fallbackText, lang, mode);
    } else {
      playGlobalSpeech(rt, opts.fallbackText, lang, mode);
    }
    return true;
  }
  return false;
}

export function playEduSequence(
  rt: AudioRuntime,
  ensureReady: () => boolean,
  steps: readonly EduSequenceStep[],
  opts: {
    gapMs?: number;
    fallbackText?: string;
    lang?: GlobalLangCode;
    mode?: EduVoiceMode;
    gain?: number;
    echoMix?: number;
  } = {},
): boolean {
  if (rt.muted || steps.length === 0) return false;
  if (ensureReady() && rt.ctx && rt.masterGain) {
    const resolved: AudioBuffer[] = [];
    let allFound = true;
    for (const step of steps) {
      const candidates = step.folders?.length ? step.folders : step.folder ? [step.folder] : [];
      const buf = candidates.length > 0 ? resolveSfxBuffer(rt, candidates) : null;
      if (!buf) { allFound = false; break; }
      resolved.push(buf);
    }
    if (allFound && resolved.length === steps.length) {
      const gapSec = Math.max(0.02, Math.min(0.45, (opts.gapMs ?? 65) / 1000));
      let cursor = rt.ctx.currentTime + 0.015;
      let totalSec = 0;
      for (let i = 0; i < resolved.length; i++) {
        const dur = scheduleBufferAt(rt, resolved[i], cursor, {
          gain: opts.gain ?? 1.3,
          echoMix: opts.echoMix ?? 0.05,
        });
        cursor += dur + (i < resolved.length - 1 ? gapSec : 0);
        totalSec += dur + (i < resolved.length - 1 ? gapSec : 0);
      }
      scheduleSpeechDuck(rt, Math.max(900, Math.round(totalSec * 1000) + 180));
      return true;
    }
  }
  if (rt.sfxLoadPromise) {
    let playedAfterLoad = false;
    void rt.sfxLoadPromise.then(() => {
      if (rt.muted || !ensureReady() || !rt.ctx || !rt.masterGain) return;
      const resolvedRetry: AudioBuffer[] = [];
      let allRetry = true;
      for (const step of steps) {
        const candidates = step.folders?.length ? step.folders : step.folder ? [step.folder] : [];
        const buf = candidates.length > 0 ? resolveSfxBuffer(rt, candidates) : null;
        if (!buf) { allRetry = false; break; }
        resolvedRetry.push(buf);
      }
      if (allRetry && resolvedRetry.length === steps.length) {
        playedAfterLoad = true;
        const gapSec = Math.max(0.02, Math.min(0.45, (opts.gapMs ?? 65) / 1000));
        let cursor = rt.ctx.currentTime + 0.015;
        let totalSec = 0;
        for (let i = 0; i < resolvedRetry.length; i++) {
          const dur = scheduleBufferAt(rt, resolvedRetry[i], cursor, {
            gain: opts.gain ?? 1.3,
            echoMix: opts.echoMix ?? 0.05,
          });
          cursor += dur + (i < resolvedRetry.length - 1 ? gapSec : 0);
          totalSec += dur + (i < resolvedRetry.length - 1 ? gapSec : 0);
        }
        scheduleSpeechDuck(rt, Math.max(900, Math.round(totalSec * 1000) + 180));
      } else if (!playedAfterLoad && opts.fallbackText && canUseTts(rt, opts.mode ?? 'clip')) {
        const lang = opts.lang ?? 'en';
        if (lang === 'en' || lang === 'id') speakEdu(rt, opts.fallbackText, lang, opts.mode ?? 'hybrid');
        else playGlobalSpeech(rt, opts.fallbackText, lang, opts.mode ?? 'hybrid');
      }
    });
    return true;
  }
  if (opts.fallbackText && canUseTts(rt, opts.mode ?? 'clip')) {
    const lang = opts.lang ?? 'en';
    if (lang === 'en' || lang === 'id') {
      speakEdu(rt, opts.fallbackText, lang, opts.mode ?? 'hybrid');
    } else {
      playGlobalSpeech(rt, opts.fallbackText, lang, opts.mode ?? 'hybrid');
    }
    return true;
  }
  return false;
}
