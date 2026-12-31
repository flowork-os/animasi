import * as THREE from 'three';
import type { EngineSoundClass } from '../sim/types.ts';
import type { GlobalLangCode } from '../sim/studioPro.ts';
import type { EduSequenceStep, EduVoiceMode } from '../sim/eduVoiceCatalog.ts';
import type { VocalReactionKind, WeaponAudioKind } from '../sim/battleVoices.ts';
import type { AudioChannel, AudioSandboxScope } from '../sim/audioSandbox.ts';
import type { ModeAudioPolicy } from '../sim/modeSandbox.ts';
import { createAudioRuntime } from './audio/runtime.ts';
import {
  clearChannelTimers,
  isChannelAllowed,
  setMusicFade,
  setMuted,
  setVolumes,
  stopGuessSoundAudio,
} from './audio/sandboxAndGains.ts';
import { applyModeAudioPolicy, flushAllTransientAudio, setSandboxScope } from './audio/sandboxPolicy.ts';
import {
  attachMusicElement,
  clearMusicBufferCache,
  loadAndPlayMusicBuffer,
  pauseMusicBuffer,
  setMusicBufferLoop,
  stopMusicBuffer,
} from './audio/musicPlayer.ts';
import { disposeAudioRuntime, ensureContextReady, unlockAudioContext } from './audio/contextLifecycle.ts';
import { ensureRunning, getRecordingAudioTracks, setRecordingActive } from './audio/recordingTap.ts';
import { getAiSfxCount, getSfxLibraryStats, loadAiSfxPack, rescanSfxFolders } from './audio/sfxLoader.ts';
import { playTrailerRattle, setEngineAsset, stopRealEngineLoop, updateEngine } from './audio/engineLoops.ts';
import { tickMovementStep } from './audio/steps.ts';
import { playSirenPulse, setHorn, tickMovingSiren } from './audio/sirensAndHorn.ts';
import {
  playBoing,
  playDominoClack,
  playFoamWashBubbles,
  playGateDing,
  playImpact,
  playPop,
  playSwingGateWhoosh,
  playTrampolineBoing,
  playUiClick,
  tickTurnSignal,
} from './audio/worldFoley.ts';
import { playCrash, playFireCrackle, playFireworkBurst, playThunder, playWaterSpray } from './audio/weatherAndCrash.ts';
import { playVocalReaction } from './audio/vocalReactions.ts';
import { playExplosion, playSfxPreview, playWeaponFire } from './audio/combatSfx.ts';
import { playEduCue, playEduSequence, playGlobalSpeech, speakEdu, stopEduVoice } from './audio/eduSpeech.ts';
import {
  playAnimalVoice,
  playLetterVoice,
  playNumberVoice,
  playPhonicsVoice,
  playShapeVoice,
  playWordVoice,
} from './audio/eduVoices.ts';
import {
  playBirthdayVoice,
  playColoredVehicleVoice,
  playCtaVoice,
  playGarageSortVoice,
  playQuizPraiseVoice,
  playQuizPromptVoice,
  playRescueActVoice,
} from './audio/eduAnnouncements.ts';
import {
  playBirthdaySongChime,
  playCountdownTick,
  playCountPopChime,
  playGarageSuccessChime,
  playPaintColorVoice,
  playPaintSpraySound,
  playQuizSuccessFanfare,
  playTunnelWashChime,
} from './audio/eduChimes.ts';
import { playBlackboxMysterySound, playCreatureVoice, playEduCta, playGuessSoundClue, playGuessSoundPrompt, playGuessSoundPromptThenClue, playGuessSoundReveal } from './audio/guessSound.ts';
import { playCustomQuizAudio } from './audio/customQuizAudio.ts';

export {
  formatLetterTtsText,
  formatWordTtsText,
  resolveRealSfxFolder,
  pickRecordMimeType,
  getRecordMimeCandidates,
  pickRecordMimeTypeForFormat,
  resolveActiveEngineAudio,
  type EngineAudioCandidate,
  type ActiveEngineDecision,
  type RecordMimeSelection,
} from './audio/helpers.ts';

export class StudioAudioEngine {
  private readonly rt = createAudioRuntime();
  private readonly stopEngineLoop = (immediate = false) => stopRealEngineLoop(this.rt, immediate);
  private readonly loadSfx = (force = false) => loadAiSfxPack(this.rt, force);
  private readonly unlockCtx = (skip = false) =>
    unlockAudioContext(this.rt, { loadAiSfxPack: this.loadSfx, stopRealEngineLoop: this.stopEngineLoop }, skip);
  private readonly ensureReady = () => ensureContextReady(this.rt, this.unlockCtx, this.loadSfx);
  private readonly horn = (on: boolean) => setHorn(this.rt, () => this.unlockCtx(), on);
  private readonly vocal = (kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number; seed?: number }) =>
    playVocalReaction(this.rt, this.ensureReady, kind, opts);
  private readonly crash = (strength = 0.7, distanceScale = 1) =>
    playCrash(this.rt, this.ensureReady, this.vocal, strength, distanceScale);
  private readonly siren = (kind: 'police_car' | 'fire_truck' | 'ambulance' = 'police_car', intensity = 1, ch: AudioChannel = 'siren') =>
    playSirenPulse(this.rt, this.ensureReady, kind, intensity, ch);
  private readonly step = (assetId: string, speedAbs: number, maxSpeed: number, clockSec: number, ch: AudioChannel = 'movement_step') =>
    tickMovementStep(this.rt, this.ensureReady, assetId, speedAbs, maxSpeed, clockSec, ch);
  private readonly quizFanfare = (opts?: { skipPraise?: boolean }) =>
    playQuizSuccessFanfare(this.rt, this.ensureReady, this.vocal, opts);

  public setOnContextReset(cb: (() => void) | null): void { this.rt.onContextReset = cb; }
  public loadAndPlayMusicBuffer(track: { url: string; fileObj?: File }, opts: { loop: boolean; restart?: boolean; onEnded?: () => void }): Promise<boolean> {
    return loadAndPlayMusicBuffer(this.rt, this.unlockCtx, track, opts);
  }
  public pauseMusicBuffer(): void { pauseMusicBuffer(this.rt); }
  public stopMusicBuffer(): void { stopMusicBuffer(this.rt); }
  public setMusicBufferLoop(loop: boolean): void { setMusicBufferLoop(this.rt, loop); }
  public isMusicBufferActive(): boolean { return this.rt.musicBufferPlaying && this.rt.musicBufferSource !== null; }
  public clearMusicBufferCache(url?: string): void { clearMusicBufferCache(this.rt, url); }
  public unlock(skipInitialSfxLoad = false): void { this.unlockCtx(skipInitialSfxLoad); }
  public loadAiSfxPack(forceRescan = false): Promise<number> { return this.loadSfx(forceRescan); }
  public getAiSfxCount(): number { return getAiSfxCount(this.rt); }
  public getSfxLibraryStats(): { totalFiles: number; folderCount: number } { return getSfxLibraryStats(this.rt); }
  public rescanSfxFolders(): Promise<{ totalFiles: number; folderCount: number }> { return rescanSfxFolders(this.rt, this.unlockCtx); }
  public ensureRunning(): void { ensureRunning(this.rt, this.unlockCtx); }
  public getRecordingAudioTracks(clone = false): MediaStreamTrack[] { return getRecordingAudioTracks(this.rt, () => this.ensureRunning(), clone); }
  public setRecordingActive(active: boolean): void {
    setRecordingActive(this.rt, { unlock: this.unlockCtx, getAiSfxCount: () => getAiSfxCount(this.rt), loadAiSfxPack: this.loadSfx }, active);
  }
  public setMuted(muted: boolean): void { setMuted(this.rt, muted); }
  public setVolumes(opts: { master?: number; engine?: number; sfx?: number; ambient?: number; music?: number }): void { setVolumes(this.rt, opts); }
  public setMusicFade(fade: number): void { setMusicFade(this.rt, fade); }
  public setAutoDucking(enabled: boolean): void { this.rt.autoDucking = enabled; setMusicFade(this.rt, this.rt.musicFade); }
  public setMusicPlaying(playing: boolean): void { this.rt.musicPlaying = playing; }
  public getSandboxScope(): AudioSandboxScope { return this.rt.sandboxScope; }
  public isChannelAllowed(channel: AudioChannel): boolean { return isChannelAllowed(this.rt, channel); }
  public clearChannelTimers(channel: AudioChannel): void { clearChannelTimers(this.rt, channel); }
  public setSandboxScope(scope: AudioSandboxScope): void { setSandboxScope(this.rt, scope, this.horn); }
  public applyModeAudioPolicy(policy: ModeAudioPolicy): void { applyModeAudioPolicy(this.rt, policy, this.stopEngineLoop, this.horn); }
  public flushAllTransientAudio(): void { flushAllTransientAudio(this.rt, this.stopEngineLoop, this.horn); }
  public stopGuessSoundAudio(): void { stopGuessSoundAudio(this.rt); }
  public setEngineClass(cls: EngineSoundClass): void { setEngineAsset(this.rt, null, cls); }
  public setEngineAsset(assetId: string | null | undefined, cls: EngineSoundClass): void { setEngineAsset(this.rt, assetId, cls); }
  public updateEngine(active: boolean, speedAbs: number, maxSpeed: number, distanceScale = 1): void {
    updateEngine(this.rt, active, speedAbs, maxSpeed, distanceScale);
  }
  public playTrailerRattle(assetId: string, speedAbs: number): void { playTrailerRattle(this.rt, this.ensureReady, assetId, speedAbs); }
  public tickMovementStep(assetId: string, speedAbs: number, maxSpeed: number, clockSec: number, ch: AudioChannel = 'movement_step'): void {
    this.step(assetId, speedAbs, maxSpeed, clockSec, ch);
  }
  public tickMovingSiren(kind: 'police_car' | 'fire_truck' | 'ambulance', clockSec: number, urgent = false, distanceScale = 1): void {
    tickMovingSiren(this.rt, this.ensureReady, kind, clockSec, urgent, distanceScale);
  }
  public setHorn(on: boolean): void { this.horn(on); }
  public playImpact(strength = 0.6, distanceScale = 1): void { playImpact(this.rt, this.ensureReady, strength, distanceScale); }
  public playGateDing(): void { playGateDing(this.rt, this.ensureReady); }
  public playPop(): void { playPop(this.rt); }
  public playBoing(): void { playBoing(this.rt); }
  public playTrampolineBoing(): void { playTrampolineBoing(this.rt, this.ensureReady); }
  public playDominoClack(chainStep = 0): void { playDominoClack(this.rt, this.ensureReady, chainStep); }
  public playSwingGateWhoosh(): void { playSwingGateWhoosh(this.rt, this.ensureReady); }
  public playFoamWashBubbles(): void { playFoamWashBubbles(this.rt); }
  public playCrash(strength = 0.7, distanceScale = 1): void { this.crash(strength, distanceScale); }
  public playVocalReaction(kind: VocalReactionKind | 'blast', opts?: { priority?: boolean; distanceScale?: number; seed?: number }): void {
    this.vocal(kind, opts);
  }
  public playCartoonScream(kind: 'human' | 'animal'): void { this.vocal(kind === 'animal' ? 'animal' : 'scream', { priority: true }); }
  public setVocalReactionsSuppressed(suppressed: boolean): void { this.rt.vocalReactionsSuppressed = suppressed; }
  public setEduCleanAudioMode(enabled: boolean): void { this.rt.eduCleanAudioMode = enabled; }
  public setTtsSuppressed(suppressed: boolean): void { this.rt.ttsSuppressed = suppressed; if (suppressed) stopEduVoice(this.rt); }
  public setSafeRecordNoTts(enabled: boolean): void { this.rt.safeRecordNoTts = enabled; if (enabled) stopEduVoice(this.rt); }
  public playEduCue(folders: readonly string[], opts?: { fallbackText?: string; lang?: GlobalLangCode; mode?: EduVoiceMode; gain?: number; echoMix?: number }): boolean {
    return playEduCue(this.rt, this.ensureReady, folders, opts);
  }
  public playEduSequence(steps: readonly EduSequenceStep[], opts?: { gapMs?: number; fallbackText?: string; lang?: GlobalLangCode; mode?: EduVoiceMode; gain?: number; echoMix?: number }): boolean {
    return playEduSequence(this.rt, this.ensureReady, steps, opts);
  }
  public playLetterVoice(rawLetter: string, lang: 'en' | 'id' = 'en'): void { playLetterVoice(this.rt, this.ensureReady, rawLetter, lang); }
  public playWordVoice(word: string, lang: 'en' | 'id' = 'en'): void { playWordVoice(this.rt, this.ensureReady, word, lang); }
  public playShapeVoice(rawShape: string, lang: 'en' | 'id' = 'en'): void { playShapeVoice(this.rt, this.ensureReady, rawShape, lang); }
  public playNumberVoice(rawNum: string | number, lang: GlobalLangCode = 'en', opts?: { skipChime?: boolean }): void {
    playNumberVoice(this.rt, this.ensureReady, rawNum, lang, opts);
  }
  public playAnimalVoice(assetId: string, lang: 'en' | 'id' = 'en'): void { playAnimalVoice(this.rt, this.ensureReady, this.vocal, assetId, lang); }
  public playPhraseVoice(
    text: string,
    lang: 'en' | 'id' = 'en',
    mode: EduVoiceMode = 'tts-only',
    opts?: { rate?: number; pitch?: number; minDuckMs?: number; allowEvenIfNoTts?: boolean },
  ): void {
    if (!this.rt.muted && text.trim()) speakEdu(this.rt, text, lang, mode, opts);
  }
  public isEduVoiceBusy(): boolean {
    if (this.rt.muted) return false;
    if (typeof performance !== 'undefined' && performance.now() < this.rt.speechDuckUntil) return true;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        return Boolean(window.speechSynthesis.speaking || window.speechSynthesis.pending);
      } catch {
        return false;
      }
    }
    return false;
  }
  public stopEduVoice(): void {
    stopEduVoice(this.rt);
  }
  public playColoredVehicleVoice(assetId: string, colorHex: string, fallbackPhrase: string, lang: GlobalLangCode = 'en'): void {
    playColoredVehicleVoice(this.rt, this.ensureReady, assetId, colorHex, fallbackPhrase, lang);
  }
  public playGarageSortVoice(colorHexOrKey: string, matched: boolean, fallbackPhrase: string, lang: GlobalLangCode = 'en'): void {
    playGarageSortVoice(this.rt, this.ensureReady, colorHexOrKey, matched, fallbackPhrase, lang);
  }
  public playQuizPromptVoice(kind: 'letter' | 'number' | 'shape' | 'animal', target: string, fallbackPrompt: string, lang: 'en' | 'id' = 'en'): void {
    playQuizPromptVoice(this.rt, this.ensureReady, kind, target, fallbackPrompt, lang);
  }
  public playQuizPraiseVoice(lang: 'en' | 'id' = 'en', target?: { kind: 'letter' | 'number' | 'shape' | 'animal'; key: string }): void {
    playQuizPraiseVoice(this.rt, this.ensureReady, lang, target);
  }
  public playRescueActVoice(actIndex: number, fallbackLine: string, lang: GlobalLangCode = 'en'): void {
    playRescueActVoice(this.rt, this.ensureReady, actIndex, fallbackLine, lang);
  }
  public playCtaVoice(fallbackLine: string, lang: GlobalLangCode = 'en'): void { playCtaVoice(this.rt, this.ensureReady, fallbackLine, lang); }
  public playBirthdayVoice(bannerText: string, lang: GlobalLangCode = 'en'): void { playBirthdayVoice(this.rt, this.ensureReady, bannerText, lang); }
  public playTunnelWashChime(): void { playTunnelWashChime(this.rt, this.ensureReady); }
  public playPaintSpraySound(intensity = 1): void { playPaintSpraySound(this.rt, intensity, this.ensureReady); }
  public playPaintColorVoice(
    spec: { id: string; hex: string; nameEn: string; nameId: string },
    opts: { lang: 'en' | 'id' | 'both'; phraseStyle: 'color' | 'color_vehicle'; assetId?: string; fallbackPhrase: string; preferTts?: boolean },
  ): void {
    playPaintColorVoice(this.rt, this.ensureReady, spec, opts);
  }
  public playQuizSuccessFanfare(opts?: { skipPraise?: boolean }): void { this.quizFanfare(opts); }
  public playCountdownTick(value: 1 | 2 | 3): void { playCountdownTick(this.rt, this.ensureReady, value); }
  public playCreatureVoice(assetId: string): boolean { return playCreatureVoice(this.rt, this.ensureReady, assetId); }
  public playBlackboxMysterySound(intensity = 1): void {
    playBlackboxMysterySound(this.rt, this.ensureReady, intensity);
  }
  public playGuessSoundPrompt(lang: 'en' | 'id' = 'id'): void {
    playGuessSoundPrompt(this.rt, lang);
  }
  public playGuessSoundPromptThenClue(assetId: string, lang: 'en' | 'id' = 'id'): void {
    playGuessSoundPromptThenClue(this.rt, { ensureReady: this.ensureReady, tickStep: this.step, playSiren: this.siren }, assetId, lang);
  }
  public playGuessSoundClue(assetId: string, _lang: 'en' | 'id' = 'id'): void {
    playGuessSoundClue(this.rt, { ensureReady: this.ensureReady, tickStep: this.step, playSiren: this.siren }, assetId);
  }
  public playGuessSoundReveal(
    assetId: string,
    lang: 'en' | 'id' = 'id',
    revealMeta?: { label?: string; kind?: 'animal' | 'vehicle' },
  ): void {
    playGuessSoundReveal(this.rt, this.ensureReady, this.quizFanfare, assetId, lang, revealMeta);
  }
  public playEduCta(lang: 'en' | 'id' = 'id'): void { playEduCta(this.rt, this.ensureReady, lang); }
  public playCustomQuizAudio(itemId: string, opts?: { gain?: number; skipStop?: boolean }): Promise<boolean> {
    return playCustomQuizAudio(this.rt, this.ensureReady, itemId, opts);
  }
  public playGlobalSpeech(text: string, langCode: GlobalLangCode = 'en', mode: EduVoiceMode = 'clip'): void {
    playGlobalSpeech(this.rt, text, langCode, mode);
  }
  public playPhonicsVoice(rawLetter: string, langCode: GlobalLangCode = 'en'): void { playPhonicsVoice(this.rt, this.ensureReady, rawLetter, langCode); }
  public playGarageSuccessChime(): void { playGarageSuccessChime(this.rt, this.ensureReady, this.vocal); }
  public playCountPopChime(n: number): void { playCountPopChime(this.rt, n); }
  public playBirthdaySongChime(): void { playBirthdaySongChime(this.rt, this.ensureReady); }
  public playFireworkBurst(): void { playFireworkBurst(this.rt, this.ensureReady); }
  public playExplosion(strength = 0.9, opts?: { priority?: boolean; distanceScale?: number; weaponId?: string }): void {
    playExplosion(this.rt, this.ensureReady, this.vocal, strength, opts);
  }
  public playFireCrackle(): void { playFireCrackle(this.rt); }
  public playSirenPulse(kind: 'police_car' | 'fire_truck' | 'ambulance' = 'police_car', intensity = 1, ch: AudioChannel = 'siren'): void {
    this.siren(kind, intensity, ch);
  }
  public playWaterSpray(): void { playWaterSpray(this.rt, this.ensureReady); }
  public playThunder(): void { playThunder(this.rt, this.ensureReady); }
  public playWeaponFire(kind: WeaponAudioKind, opts?: { priority?: boolean; distanceScale?: number }): void {
    playWeaponFire(this.rt, this.ensureReady, kind, opts);
  }
  public playUiClick(): void { playUiClick(this.rt); }
  public tickTurnSignal(active: boolean, elapsedSec: number): void { tickTurnSignal(this.rt, active, elapsedSec); }
  public attachMusicElement(el: HTMLAudioElement | null): void { attachMusicElement(this.rt, el); }
  public playSfxPreview(kind: 'shot' | 'explosion' | 'crash' | 'scream' | 'groan' | 'rage' | 'yelp' | 'cheer' | 'letter'): void {
    playSfxPreview(this.rt, { unlock: this.unlockCtx, ensureReady: this.ensureReady, playCrash: this.crash, playVocal: this.vocal }, kind);
  }
  public dispose(): void { disposeAudioRuntime(this.rt, this.horn, this.stopEngineLoop); }
}

export const _unusedVecRef = new THREE.Vector3();
