import * as THREE from 'three';
import type { EngineSoundClass } from '../sim/types.ts';
import { getLetterNoteFreq, getShapeDef, getShapeNoteFreq, normalizeAlphabetLetter, normalizeShapeKind } from '../sim/pluggable.ts';
import { getAnimalEduInfo, getNumberNoteFreq, getNumberWordEn, getNumberWordId, normalizeNumberValue } from '../sim/edu.ts';
import { GLOBAL_LANGUAGES, getPhonicsInfo, type GlobalLangCode } from '../sim/studioPro.ts';
import { clampVolumeUnit, computeBufferResumeOffset, computeIndependentBusGains } from '../sim/musicLibrary.ts';
import {
  buildAnimalSfxKey,
  buildLetterSfxKey,
  buildNumberSfxKey,
  buildShapeSfxKey,
  getWeaponSfxFolderCandidates,
  normalizeSfxFolderKey,
  normalizeSfxManifest,
  pickRandomIndexAntiRepeat,
} from '../sim/sfxLibrary.ts';
import {
  buildBirthdayGenericFolders,
  buildColoredVehicleSequence,
  buildGarageSortSequence,
  buildQuizPromptSequence,
  buildRescueActFolders,
  shouldAllowTtsFallback,
  toClipLang,
  type EduSequenceStep,
  type EduVoiceMode,
} from '../sim/eduVoiceCatalog.ts';
import {
  VOCAL_FORMANT_PRESETS,
  computeDuckFactors,
  getWeaponLayerSpec,
  pickVocalVariant,
  shouldTriggerCooldown,
  type VocalReactionKind,
  type WeaponAudioKind,
} from '../sim/battleVoices.ts';
import {
  computeVehicleAudioParams,
  resolveStepIntervalSec,
  resolveStepSoundProfile,
  resolveVehicleMovementSound,
} from '../sim/movementSounds.ts';
import {
  isChannelAllowedInScope,
  type AudioChannel,
  type AudioSandboxScope,
} from '../sim/audioSandbox.ts';
import {
  isModeAudioChannelAllowed,
  type ModeAudioPolicy,
} from '../sim/modeSandbox.ts';
import { resolveCreatureSoundProfile } from '../sim/animalSoundSynth.ts';
import {
  getEntityAudioUrl,
  getUniqueEntityAudioUrlsToPreload,
  hasEntityBundle,
} from '../entities/loader.ts';
import type { EntityAudioSlot } from '../entities/types.ts';
import {
  getUniqueWeaponAudioUrlsToPreload,
  getWeaponAudioUrls,
} from '../weapons/loader.ts';

/**
 * Formats an alphabet letter for clear TTS pronunciation (uppercase A–Z prevents
 * English TTS from reading lowercase "a" as the article "uh").
 */
export function formatLetterTtsText(rawLetter: string): string {
  return normalizeAlphabetLetter(rawLetter);
}

/**
 * Formats a completed word in Title Case so TTS reads it naturally as a whole word
 * (e.g. "ARKA" -> "Arka") instead of spelling out uppercase letters as an acronym.
 */
export function formatWordTtsText(rawWord: string): string {
  const cleaned = rawWord.trim().replace(/\s+/g, ' ');
  if (!cleaned) return '';
  return cleaned
    .split(' ')
    .map((part) => (part ? part.charAt(0).toUpperCase() + part.slice(1).toLowerCase() : ''))
    .join(' ');
}

/**
 * Resolves the single canonical non-duplicate SFX folder path for any real recorded asset:
 * - Animals & birds (16): `hewan_sfx/<assetId>` (separate from spoken names in `edu/hewan/`)
 * - Monster roar (1): `aksi/monster_titan`
 * - Vehicles, aircraft, boats, tanks, tractors & trailers (26): `kendaraan_sfx/<assetId>`
 */
export function resolveRealSfxFolder(assetId: string): string {
  if (resolveCreatureSoundProfile(assetId)) {
    return `hewan_sfx/${assetId}`;
  }
  if (assetId === 'monster_titan') {
    return 'aksi/monster_titan';
  }
  return `kendaraan_sfx/${assetId}`;
}

export class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private ambientGain: GainNode | null = null;
  private ambientFilter: BiquadFilterNode | null = null;
  private started = false;
  private muted = false;
  private masterVol = 0.7;
  private engineVol = 0.45;
  private sfxVol = 0.7;
  private ambientVol = 0.2;
  private musicVol = 0.55;
  private currentClass: EngineSoundClass = 'truck';
  private currentAssetId: string | null = null;
  private engineWhineOsc: OscillatorNode | null = null;
  private engineWhineGain: GainNode | null = null;
  private engineNoiseFilter: BiquadFilterNode | null = null;
  private engineNoiseGain: GainNode | null = null;
  private realEngineLoopSource: AudioBufferSourceNode | null = null;
  private realEngineLoopGain: GainNode | null = null;
  private realEngineLoopAssetId: string | null = null;
  private lastEnginePulseAt = 0;
  private prevEngineSpeedAbs = 0;
  private lastAirBrakeAt = 0;
  private lastTrailerRattleAt = 0;
  private lastStepAtByAsset = new Map<string, number>();
  private stepSideToggle = new Map<string, number>();
  private lastMovingSirenAt = new Map<string, number>();
  private hornOsc: OscillatorNode | null = null;
  private hornGain: GainNode | null = null;
  private lastTickTime = 0;
  private autoDucking = true;
  private musicPlaying = false;
  private speechDuckUntil = 0;
  private speechDuckTimer: number | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private sfxGainNode: GainNode | null = null;
  private sfxLimiter: DynamicsCompressorNode | null = null;
  // Audio Sandbox channel sub-buses (hardware-level isolation so blocked channels can NEVER leak!)
  private sandboxScope: AudioSandboxScope = 'editor';
  private activeAudioPolicy: ModeAudioPolicy | null = null;
  private ambientAllowed = true;
  private engineBus: GainNode | null = null;
  private sirenBus: GainNode | null = null;
  private vocalBus: GainNode | null = null;
  private worldSfxBus: GainNode | null = null;
  private stepBus: GainNode | null = null;
  private eduBus: GainNode | null = null;
  private sandboxTimers = new Map<AudioChannel, number[]>();
  private lastWeaponSfxAt = 0;
  private lastExplosionSfxAt = 0;
  private lastWaterSfxAt = 0;
  private activeWeaponVoices = 0;
  private activeExplosionVoices = 0;
  private activeVocalVoices = 0;
  private vocalSeq = 0;
  private lastVocalAtByKind: Record<string, number> = {};
  private noiseBuffer: AudioBuffer | null = null;
  private driveCurves = new Map<number, Float32Array<ArrayBuffer>>();
  private echoInput: GainNode | null = null;
  private sfxBuffers = new Map<string, AudioBuffer[]>();
  private entityBuffers = new Map<string, AudioBuffer>();
  private weaponBuffers = new Map<string, AudioBuffer>();
  private lastSfxIdxByFolder = new Map<string, number>();
  private sfxLoadPromise: Promise<number> | null = null;
  private lastAutoExplodeReactAt = -99;
  private lastAutoCrashReactAt = -99;

  // Custom playlist audio element & WebM/MP4 recording audio tap
  private musicEl: HTMLAudioElement | null = null;
  private musicBus: GainNode | null = null;
  private musicFade = 1;
  private lastAppliedMusicGain = -1;
  private lastAppliedMasterGain = -1;
  private recordDest: MediaStreamAudioDestinationNode | null = null;
  private musicSourceMap = new WeakMap<HTMLAudioElement, { ctx: AudioContext; node: MediaElementAudioSourceNode }>();
  private onContextReset: (() => void) | null = null;
  private recordKeepaliveOsc: OscillatorNode | null = null;
  private recordKeepaliveGain: GainNode | null = null;

  // Resilient Web Audio AudioBuffer music player (immune to HTML5 <audio>/blob pauses & download focus loss)
  private musicBufferCache = new Map<string, AudioBuffer>();
  private musicBufferSource: AudioBufferSourceNode | null = null;
  private musicBufferUrl: string | null = null;
  private musicBufferStartedAtCtxTime = 0;
  private musicBufferOffsetSec = 0;
  private musicBufferDurationSec = 0;
  private musicBufferLoop = false;
  private musicBufferPlaying = false;
  private musicBufferSeq = 0;
  private musicBufferOnEnded: (() => void) | null = null;
  private ctxStateChangeHandler: (() => void) | null = null;
  private lastCtxStateResumeAtMs = 0;

  public setOnContextReset(cb: (() => void) | null): void {
    this.onContextReset = cb;
  }

  private captureMusicBufferOffset(): void {
    if (!this.musicBufferSource || !this.ctx || !this.musicBufferPlaying) return;
    this.musicBufferOffsetSec = computeBufferResumeOffset(
      this.musicBufferOffsetSec,
      this.musicBufferStartedAtCtxTime,
      this.ctx.currentTime,
      this.musicBufferDurationSec,
      this.musicBufferLoop,
    );
  }

  private detachMusicBufferSource(): void {
    const src = this.musicBufferSource;
    this.musicBufferSource = null;
    if (src) {
      try {
        src.onended = null;
        src.stop();
        src.disconnect();
      } catch {
        // already stopped
      }
    }
  }

  private startMusicBufferNode(
    buffer: AudioBuffer,
    url: string,
    offsetSec: number,
    loop: boolean,
    onEnded?: () => void,
  ): boolean {
    if (!this.ctx || !this.musicBus) return false;
    this.resumeIfSuspended();
    this.detachMusicBufferSource();
    const safeDur = Number.isFinite(buffer.duration) && buffer.duration > 0 ? buffer.duration : 0;
    if (safeDur <= 0) return false;
    const safeOffset = loop ? Math.max(0, offsetSec) % safeDur : Math.max(0, Math.min(safeDur - 0.01, offsetSec));
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = loop;
    src.connect(this.musicBus);
    this.musicBufferSource = src;
    this.musicBufferUrl = url;
    this.musicBufferDurationSec = safeDur;
    this.musicBufferOffsetSec = safeOffset;
    this.musicBufferStartedAtCtxTime = this.ctx.currentTime;
    this.musicBufferLoop = loop;
    this.musicBufferPlaying = true;
    this.musicBufferOnEnded = onEnded ?? null;
    src.onended = () => {
      // Ignore stops caused by pause(), track switch, loop toggle, or context reset
      if (this.musicBufferSource !== src || !this.musicBufferPlaying) return;
      this.musicBufferSource = null;
      if (this.musicBufferLoop) {
        return;
      }
      this.musicBufferOffsetSec = 0;
      this.musicBufferPlaying = false;
      const cb = this.musicBufferOnEnded;
      cb?.();
    };
    try {
      src.start(0, safeOffset);
      this.lastAppliedMusicGain = -1;
      this.applyMusicDuckVolume();
      return true;
    } catch {
      this.musicBufferSource = null;
      this.musicBufferPlaying = false;
      return false;
    }
  }

  /**
   * Loads (and caches) an MP3/WAV/OGG/M4A track into a Web Audio AudioBuffer and plays it directly
   * through musicBus -> limiter -> speakers & MediaRecorder tap. Completely avoids HTML5 <audio>/blob
   * pipeline pauses, stalls, and Chromium download-bubble focus drops.
   * Returns false only if the file is too large (>40MB) or fails to decode so caller can fall back to <audio>.
   */
  public async loadAndPlayMusicBuffer(
    track: { url: string; fileObj?: File },
    opts: { loop: boolean; restart?: boolean; onEnded?: () => void },
  ): Promise<boolean> {
    this.unlock(true);
    if (!this.ctx || !this.musicBus) return false;
    this.resumeIfSuspended();
    const seq = ++this.musicBufferSeq;
    const isSameTrack = this.musicBufferUrl === track.url;
    const wantOffset = !opts.restart && isSameTrack ? this.musicBufferOffsetSec : 0;

    // Fast path: already decoded & cached
    const cached = this.musicBufferCache.get(track.url);
    if (cached) {
      if (seq !== this.musicBufferSeq) return false;
      if (isSameTrack && this.musicBufferPlaying && this.musicBufferSource && !opts.restart) {
        this.musicBufferLoop = opts.loop;
        this.musicBufferSource.loop = opts.loop;
        this.musicBufferOnEnded = opts.onEnded ?? null;
        this.resumeIfSuspended();
        return true;
      }
      return this.startMusicBufferNode(cached, track.url, wantOffset, opts.loop, opts.onEnded);
    }

    // Stream giant files (>40MB) via <audio> fallback to keep tab memory safe
    if (track.fileObj && track.fileObj.size > 40 * 1024 * 1024) {
      return false;
    }

    try {
      let ab: ArrayBuffer;
      if (track.fileObj) {
        ab = await track.fileObj.arrayBuffer();
      } else {
        const res = await fetch(track.url);
        if (!res.ok) return false;
        ab = await res.arrayBuffer();
      }
      if (seq !== this.musicBufferSeq) return false;
      const ctx = this.ctx;
      if (!ctx || ctx.state === 'closed') return false;
      const buffer = await ctx.decodeAudioData(ab.slice(0));
      if (seq !== this.musicBufferSeq) return false;
      this.musicBufferCache.set(track.url, buffer);
      return this.startMusicBufferNode(buffer, track.url, 0, opts.loop, opts.onEnded);
    } catch {
      return false;
    }
  }

  public pauseMusicBuffer(): void {
    this.musicBufferSeq += 1;
    this.captureMusicBufferOffset();
    this.musicBufferPlaying = false;
    this.detachMusicBufferSource();
  }

  public stopMusicBuffer(): void {
    this.musicBufferSeq += 1;
    this.musicBufferPlaying = false;
    this.musicBufferOffsetSec = 0;
    this.musicBufferUrl = null;
    this.musicBufferDurationSec = 0;
    this.musicBufferOnEnded = null;
    this.detachMusicBufferSource();
  }

  public setMusicBufferLoop(loop: boolean): void {
    this.musicBufferLoop = loop;
    if (this.musicBufferSource) {
      this.musicBufferSource.loop = loop;
    }
  }

  public isMusicBufferActive(): boolean {
    return this.musicBufferPlaying && this.musicBufferSource !== null;
  }

  public clearMusicBufferCache(url?: string): void {
    if (url) {
      this.musicBufferCache.delete(url);
      if (this.musicBufferUrl === url) {
        this.stopMusicBuffer();
      }
    } else {
      this.musicBufferCache.clear();
    }
  }

  private resetRuntimeStateForNewContext(preserveMusicBufferState = false): void {
    if (preserveMusicBufferState) {
      this.captureMusicBufferOffset();
    }
    if (this.ctx && this.ctxStateChangeHandler) {
      try {
        this.ctx.removeEventListener('statechange', this.ctxStateChangeHandler);
      } catch {
        // ignore
      }
    }
    this.ctxStateChangeHandler = null;
    this.detachMusicBufferSource();
    if (!preserveMusicBufferState) {
      this.musicBufferPlaying = false;
      this.musicBufferOffsetSec = 0;
      this.musicBufferUrl = null;
      this.musicBufferDurationSec = 0;
      this.musicBufferOnEnded = null;
    }
    this.ctx = null;
    this.masterGain = null;
    this.engineGain = null;
    this.engineOsc = null;
    this.engineSubOsc = null;
    this.engineFilter = null;
    this.engineWhineOsc = null;
    this.engineWhineGain = null;
    this.engineNoiseFilter = null;
    this.engineNoiseGain = null;
    this.stopRealEngineLoop(true);
    this.lastEnginePulseAt = 0;
    this.prevEngineSpeedAbs = 0;
    this.lastAirBrakeAt = 0;
    this.lastTrailerRattleAt = 0;
    this.lastStepAtByAsset.clear();
    this.stepSideToggle.clear();
    this.lastMovingSirenAt.clear();
    this.ambientGain = null;
    this.ambientFilter = null;
    this.limiter = null;
    this.sfxGainNode = null;
    this.sfxLimiter = null;
    this.engineBus = null;
    this.sirenBus = null;
    this.vocalBus = null;
    this.worldSfxBus = null;
    this.stepBus = null;
    this.eduBus = null;
    this.clearAllSandboxTimers();
    this.echoInput = null;
    this.musicBus = null;
    this.noiseBuffer = null;
    this.recordDest = null;
    this.recordKeepaliveOsc = null;
    this.recordKeepaliveGain = null;
    this.hornOsc = null;
    this.hornGain = null;
    this.sfxBuffers.clear();
    this.lastSfxIdxByFolder.clear();
    this.sfxLoadPromise = null;
    this.lastWeaponSfxAt = 0;
    this.lastExplosionSfxAt = 0;
    this.lastWaterSfxAt = 0;
    this.lastCrashAt = 0;
    this.lastScreamAt = 0;
    this.lastTickTime = 0;
    this.lastAutoExplodeReactAt = -99;
    this.lastAutoCrashReactAt = -99;
    this.lastVocalAtByKind = {};
    this.activeWeaponVoices = 0;
    this.activeExplosionVoices = 0;
    this.activeVocalVoices = 0;
    this.lastAppliedMusicGain = -1;
    this.lastAppliedMasterGain = -1;
    this.speechDuckUntil = 0;
    if (this.speechDuckTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.speechDuckTimer);
      this.speechDuckTimer = null;
    }
  }

  private resumeIfSuspended(): void {
    if (this.ctx && (this.ctx.state === 'suspended' || (this.ctx.state as string) === 'interrupted')) {
      void this.ctx.resume().catch(() => {});
    }
  }

  /**
   * Ensures AudioContext is open/running and SFX buffers are loaded before playing screams,
   * explosions, weapons, or crashes so audio self-heals after downloads or OS interruptions.
   */
  private ensureContextReady(): boolean {
    if (!this.started || this.muted) return false;
    if (!this.ctx || this.ctx.state === 'closed') {
      this.unlock(false);
    } else {
      this.resumeIfSuspended();
      if (this.sfxBuffers.size === 0 && !this.sfxLoadPromise) {
        void this.loadAiSfxPack(false);
      }
    }
    return Boolean(this.ctx && this.masterGain);
  }

  public unlock(skipInitialSfxLoad = false): void {
    if (this.started) {
      if (this.ctx && this.ctx.state === 'closed') {
        const hadBoundMusic = Boolean(this.musicEl && this.musicSourceMap.has(this.musicEl));
        this.started = false;
        this.resetRuntimeStateForNewContext(true);
        if (hadBoundMusic) {
          this.onContextReset?.();
        }
      } else {
        this.resumeIfSuspended();
        if (this.musicEl && !this.musicSourceMap.has(this.musicEl)) {
          this.connectMusicElementToGraph(this.musicEl);
        }
        this.ensureRecordDest();
        if (!skipInitialSfxLoad && this.sfxBuffers.size === 0 && !this.sfxLoadPromise) {
          void this.loadAiSfxPack();
        }
        return;
      }
    }
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      // Auto-resume immediately whenever Chromium/OS suspends AudioContext during downloads or focus loss
      const ctxRef = this.ctx;
      const onStateChange = () => {
        if (this.ctx !== ctxRef || this.muted || !this.started) return;
        const st = ctxRef.state as string;
        if (st === 'suspended' || st === 'interrupted') {
          const nowMs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          if (nowMs - this.lastCtxStateResumeAtMs > 200) {
            this.lastCtxStateResumeAtMs = nowMs;
            void ctxRef.resume().catch(() => {});
          }
        }
      };
      this.ctxStateChangeHandler = onStateChange;
      ctxRef.addEventListener('statechange', onStateChange);
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : clampVolumeUnit(this.masterVol);
      // Punchy mastering limiter: loud & energetic without harsh digital clipping
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -3.5;
      this.limiter.knee.value = 10;
      this.limiter.ratio.value = 6;
      this.limiter.attack.value = 0.003;
      this.limiter.release.value = 0.12;
      this.masterGain.connect(this.limiter);
      // Dedicated music bus bypasses Game Volume (masterGain) so Musik % and Game % are 100% independent
      this.musicBus = this.ctx.createGain();
      this.musicBus.gain.value = this.muted ? 0 : clampVolumeUnit(this.musicVol) * this.musicFade;
      this.musicBus.connect(this.limiter);
      this.limiter.connect(this.ctx.destination);
      // High-headroom SFX bus preserves transient snap & sub-bass punch
      this.sfxGainNode = this.ctx.createGain();
      this.sfxGainNode.gain.value = 0.98;
      this.sfxLimiter = this.ctx.createDynamicsCompressor();
      this.sfxLimiter.threshold.value = -5;
      this.sfxLimiter.knee.value = 12;
      this.sfxLimiter.ratio.value = 8;
      this.sfxLimiter.attack.value = 0.002;
      this.sfxLimiter.release.value = 0.11;
      this.sfxGainNode.connect(this.sfxLimiter);
      this.sfxLimiter.connect(this.masterGain);
      // Hardware-isolated Audio Sandbox sub-buses
      this.engineBus = this.ctx.createGain();
      this.engineBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'engine') ? 1 : 0;
      this.engineBus.connect(this.masterGain);

      this.sirenBus = this.ctx.createGain();
      this.sirenBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'siren') ? 1 : 0;
      this.sirenBus.connect(this.sfxGainNode);

      this.vocalBus = this.ctx.createGain();
      this.vocalBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'vocal_reaction') ? 1 : 0;
      this.vocalBus.connect(this.sfxGainNode);

      this.worldSfxBus = this.ctx.createGain();
      this.worldSfxBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'world_sfx') ? 1 : 0;
      this.worldSfxBus.connect(this.sfxGainNode);

      this.stepBus = this.ctx.createGain();
      this.stepBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'movement_step') ? 1 : 0;
      this.stepBus.connect(this.sfxGainNode);

      this.eduBus = this.ctx.createGain();
      this.eduBus.gain.value = isChannelAllowedInScope(this.sandboxScope, 'edu_quiz') ? 1 : 0;
      this.eduBus.connect(this.sfxGainNode);

      // Short slapback room echo send routed into sfxGainNode (100% captured in recordings!)
      this.echoInput = this.ctx.createGain();
      this.echoInput.gain.value = 0.52;
      const echoDelay = this.ctx.createDelay(0.5);
      echoDelay.delayTime.value = 0.095;
      const echoFilter = this.ctx.createBiquadFilter();
      echoFilter.type = 'lowpass';
      echoFilter.frequency.value = 2600;
      const echoFeedback = this.ctx.createGain();
      echoFeedback.gain.value = 0.24;
      const echoWet = this.ctx.createGain();
      echoWet.gain.value = 0.34;
      this.echoInput.connect(echoDelay);
      echoDelay.connect(echoFilter);
      echoFilter.connect(echoFeedback);
      echoFeedback.connect(echoDelay);
      echoFilter.connect(echoWet);
      echoWet.connect(this.sfxGainNode);
      // Pre-allocated white noise buffer for zero-GC crisp gunshots, blasts & breath
      const nLen = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const nCh = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        nCh[i] = Math.random() * 2 - 1;
      }
      // Parallel audio tap feeding MediaRecorder so recorded MP4/WebM videos capture full studio sound!
      if (typeof this.ctx.createMediaStreamDestination === 'function') {
        this.recordDest = this.ctx.createMediaStreamDestination();
        this.limiter.connect(this.recordDest);
      }

      // Engine synth (strictly routed through engineBus so sandbox shuts it off instantaneously)
      this.engineFilter = this.ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.value = 320;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0;

      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.value = 55;
      this.engineSubOsc = this.ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.value = 27.5;

      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.engineBus);
      this.engineOsc.start();
      this.engineSubOsc.start();

      // Secondary turbine / supercharger / jet whine oscillator
      this.engineWhineOsc = this.ctx.createOscillator();
      this.engineWhineOsc.type = 'sine';
      this.engineWhineOsc.frequency.value = 320;
      this.engineWhineGain = this.ctx.createGain();
      this.engineWhineGain.gain.value = 0;
      this.engineWhineOsc.connect(this.engineWhineGain);
      this.engineWhineGain.connect(this.engineBus);
      this.engineWhineOsc.start();

      // Continuous surface/air texture noise (offroad gravel, jet whoosh, boat spray, rotor wash)
      if (this.noiseBuffer) {
        const engNoise = this.ctx.createBufferSource();
        engNoise.buffer = this.noiseBuffer;
        engNoise.loop = true;
        this.engineNoiseFilter = this.ctx.createBiquadFilter();
        this.engineNoiseFilter.type = 'bandpass';
        this.engineNoiseFilter.frequency.value = 420;
        this.engineNoiseFilter.Q.value = 0.9;
        this.engineNoiseGain = this.ctx.createGain();
        this.engineNoiseGain.gain.value = 0;
        engNoise.connect(this.engineNoiseFilter);
        this.engineNoiseFilter.connect(this.engineNoiseGain);
        this.engineNoiseGain.connect(this.engineBus);
        engNoise.start();
      }

      // Gentle ambient wind noise
      const bufSize = this.ctx.sampleRate * 2;
      const noiseBuf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < bufSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      const noiseSrc = this.ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      noiseSrc.loop = true;

      this.ambientFilter = this.ctx.createBiquadFilter();
      this.ambientFilter.type = 'bandpass';
      this.ambientFilter.frequency.value = 380;
      this.ambientFilter.Q.value = 0.7;

      this.ambientGain = this.ctx.createGain();
      this.ambientGain.gain.value = this.ambientVol * 0.08;

      noiseSrc.connect(this.ambientFilter);
      this.ambientFilter.connect(this.ambientGain);
      this.ambientGain.connect(this.masterGain);
      noiseSrc.start();

      this.started = true;
      if (!skipInitialSfxLoad) {
        void this.loadAiSfxPack();
      }
      if (this.musicEl) {
        this.connectMusicElementToGraph(this.musicEl);
      }
    } catch {
      // Ignore audio errors in restricted environments
    }
  }

  /** Preloads real folder-based audio clips from /sfx/manifest.json into Web Audio buffers (100% captured in recordings). */
  public async loadAiSfxPack(forceRescan = false): Promise<number> {
    if (!this.ctx) {
      return this.getAiSfxCount();
    }
    if (this.sfxLoadPromise) {
      await this.sfxLoadPromise;
      if (!forceRescan) {
        return this.getAiSfxCount();
      }
    } else if (!forceRescan && this.sfxBuffers.size > 0) {
      return this.getAiSfxCount();
    }

    const run = (async (): Promise<number> => {
      try {
        const res = await fetch('/sfx/manifest.json', { cache: 'no-store' });
        if (!res.ok) return this.getAiSfxCount();
        const rawManifest = (await res.json()) as unknown;
        const manifest = normalizeSfxManifest(rawManifest);
        const ctx = this.ctx;
        if (!ctx) return 0;
        const nextBuffers = new Map<string, AudioBuffer[]>();
        const tasks: { folderKey: string; url: string; priority: number }[] = [];
        for (const [folderKey, urls] of Object.entries(manifest.folders)) {
          const priority =
            folderKey.startsWith('edu/huruf_') ||
            folderKey.startsWith('edu/pujian_') ||
            folderKey.startsWith('edu/bentuk_') ||
            folderKey === 'aksi/sorak'
              ? 0
              : folderKey.startsWith('edu/')
                ? 1
                : 2;
          for (const url of urls) {
            tasks.push({ folderKey, url, priority });
          }
        }
        // Load letter, word praise, and shape clips FIRST so Eja Kata / A→Z / Shape Tour have voice almost immediately
        tasks.sort((a, b) => a.priority - b.priority);
        let cursor = 0;
        const workerCount = Math.min(8, tasks.length);
        const workers = Array.from({ length: workerCount }, async () => {
          while (true) {
            const idx = cursor++;
            if (idx >= tasks.length) return;
            if (this.ctx !== ctx || ctx.state === 'closed') return;
            const { folderKey, url } = tasks[idx];
            try {
              const audioRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
              if (!audioRes.ok) continue;
              const ab = await audioRes.arrayBuffer();
              const buf = await ctx.decodeAudioData(ab);
              const list = nextBuffers.get(folderKey);
              if (list) {
                list.push(buf);
              } else {
                nextBuffers.set(folderKey, [buf]);
              }
              // Expose newly decoded clips live so the first letter hit never misses during initial load
              if (!forceRescan && this.ctx === ctx) {
                const liveList = this.sfxBuffers.get(folderKey);
                if (liveList) {
                  liveList.push(buf);
                } else {
                  this.sfxBuffers.set(folderKey, [buf]);
                }
              }
            } catch {
              // Skip unreadable clip cleanly
            }
          }
        });
        await Promise.all(workers);
        if (this.ctx !== ctx || ctx.state === 'closed') {
          return 0;
        }
        this.sfxBuffers = nextBuffers;
        for (const existingKey of Array.from(this.lastSfxIdxByFolder.keys())) {
          if (!nextBuffers.has(existingKey)) {
            this.lastSfxIdxByFolder.delete(existingKey);
          }
        }
        // Preload self-contained Entity Bundle MP3s (deduplicated per file URL)
        const entityUrls = getUniqueEntityAudioUrlsToPreload();
        const weaponUrls = getUniqueWeaponAudioUrlsToPreload();
        await Promise.all([
          ...entityUrls.map(async (url) => {
            if (!forceRescan && this.entityBuffers.has(url)) return;
            try {
              const eRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
              if (!eRes.ok) return;
              const ab = await eRes.arrayBuffer();
              const buf = await ctx.decodeAudioData(ab);
              if (this.ctx === ctx && ctx.state !== 'closed') {
                this.entityBuffers.set(url, buf);
              }
            } catch {
              // Keep bundle isolated without cross-fallback
            }
          }),
          ...weaponUrls.map(async (url) => {
            if (!forceRescan && this.weaponBuffers.has(url)) return;
            try {
              const wRes = await fetch(url, forceRescan ? { cache: 'no-store' } : undefined);
              if (!wRes.ok) return;
              const ab = await wRes.arrayBuffer();
              const buf = await ctx.decodeAudioData(ab);
              if (this.ctx === ctx && ctx.state !== 'closed') {
                this.weaponBuffers.set(url, buf);
              }
            } catch {
              // Keep bundle isolated without cross-fallback
            }
          }),
        ]);
      } catch {
        // Gracefully keep existing buffers / procedural fallback if offline
      }
      return this.getAiSfxCount();
    })();

    this.sfxLoadPromise = run.finally(() => {
      if (this.sfxLoadPromise === run) {
        this.sfxLoadPromise = null;
      }
    });
    return this.sfxLoadPromise;
  }

  public getAiSfxCount(): number {
    let total = 0;
    this.sfxBuffers.forEach((list) => {
      total += list.length;
    });
    return total;
  }

  public getSfxLibraryStats(): { totalFiles: number; folderCount: number } {
    return {
      totalFiles: this.getAiSfxCount(),
      folderCount: this.sfxBuffers.size,
    };
  }

  public async rescanSfxFolders(): Promise<{ totalFiles: number; folderCount: number }> {
    this.unlock(true);
    await this.loadAiSfxPack(true);
    return this.getSfxLibraryStats();
  }

  private playAiBuffer(
    category: string,
    opts?: {
      gain?: number;
      rateMin?: number;
      rateMax?: number;
      echoMix?: number;
      isVocal?: boolean;
      isEduVoice?: boolean;
      channel?: AudioChannel;
    },
  ): boolean {
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return false;
    const ch: AudioChannel =
      opts?.channel ??
      (opts?.isVocal ? 'vocal_reaction' : opts?.isEduVoice ? 'edu_quiz' : 'world_sfx');
    if (!this.isChannelAllowed(ch)) return false;
    const key = normalizeSfxFolderKey(category);
    const pool = this.sfxBuffers.get(key);
    if (!pool || pool.length === 0) return false;
    const lastIdx = this.lastSfxIdxByFolder.get(key) ?? -1;
    const idx = pickRandomIndexAntiRepeat(pool.length, lastIdx);
    if (idx < 0) return false;
    this.lastSfxIdxByFolder.set(key, idx);
    const buf = pool[idx];
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus(ch);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const rMin = opts?.rateMin ?? 0.94;
    const rMax = opts?.rateMax ?? 1.07;
    src.playbackRate.value = rMin + Math.random() * (rMax - rMin);
    const gain = this.ctx.createGain();
    const target = (opts?.gain ?? 0.85) * this.sfxVol * this.getDuckFactor();
    gain.gain.setValueAtTime(Math.max(0.05, Math.min(1.15, target)), now);
    src.connect(gain);
    gain.connect(bus);
    const echoSend = (opts?.echoMix ?? 0.18) > 0 ? this.sendEcho(gain, opts?.echoMix ?? 0.18, ch) : null;
    const trackVocal = Boolean(opts?.isVocal);
    const trackEdu = Boolean(opts?.isEduVoice);
    if (trackVocal) {
      this.activeVocalVoices += 1;
    }
    if (trackEdu) {
      this.activeEduVoiceNodes.add(src);
    }
    let released = false;
    const releaseVoice = () => {
      if (released) return;
      released = true;
      if (trackVocal) {
        this.activeVocalVoices = Math.max(0, this.activeVocalVoices - 1);
      }
      if (trackEdu) {
        this.activeEduVoiceNodes.delete(src);
      }
      try {
        src.disconnect();
        gain.disconnect();
        echoSend?.disconnect();
      } catch {
        // already disconnected
      }
    };
    src.onended = releaseVoice;
    // Safety fallback so a stalled decode/playback callback can never silence future screams
    if (typeof window !== 'undefined') {
      const safeMs = Math.max(900, Math.round((buf.duration / Math.max(0.5, src.playbackRate.value)) * 1000) + 450);
      window.setTimeout(releaseVoice, safeMs);
    }
    try {
      src.start(now);
    } catch {
      releaseVoice();
      return false;
    }
    return true;
  }

  private playSfxFromFolders(
    folders: readonly string[],
    opts?: {
      gain?: number;
      rateMin?: number;
      rateMax?: number;
      echoMix?: number;
      isVocal?: boolean;
      isEduVoice?: boolean;
      channel?: AudioChannel;
    },
  ): boolean {
    for (const folder of folders) {
      if (this.playAiBuffer(folder, opts)) return true;
    }
    return false;
  }

  private resolveSfxBuffer(folders: readonly string[]): AudioBuffer | null {
    for (const folder of folders) {
      const key = normalizeSfxFolderKey(folder);
      const pool = this.sfxBuffers.get(key);
      if (!pool || pool.length === 0) continue;
      const lastIdx = this.lastSfxIdxByFolder.get(key) ?? -1;
      const idx = pickRandomIndexAntiRepeat(pool.length, lastIdx);
      if (idx < 0) continue;
      this.lastSfxIdxByFolder.set(key, idx);
      return pool[idx];
    }
    return null;
  }

  private scheduleBufferAt(
    buf: AudioBuffer,
    startTime: number,
    opts?: { gain?: number; echoMix?: number },
  ): number {
    if (!this.ctx || !this.masterGain || !this.isChannelAllowed('edu_quiz')) return 0;
    const bus = this.getChannelBus('edu_quiz');
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const gain = this.ctx.createGain();
    const target = (opts?.gain ?? 0.96) * this.sfxVol * this.getDuckFactor();
    gain.gain.setValueAtTime(Math.max(0.05, Math.min(1.15, target)), startTime);
    src.connect(gain);
    gain.connect(bus);
    const echoSend = (opts?.echoMix ?? 0.08) > 0 ? this.sendEcho(gain, opts?.echoMix ?? 0.08, 'edu_quiz') : null;
    this.activeEduVoiceNodes.add(src);
    src.onended = () => {
      this.activeEduVoiceNodes.delete(src);
      try {
        src.disconnect();
        gain.disconnect();
        echoSend?.disconnect();
      } catch {
        // already disconnected
      }
    };
    try {
      src.start(startTime);
    } catch {
      this.activeEduVoiceNodes.delete(src);
      return 0;
    }
    return Number.isFinite(buf.duration) ? buf.duration : 0;
  }

  private connectMusicElementToGraph(el: HTMLAudioElement): void {
    if (!this.ctx || (!this.musicBus && !this.masterGain)) return;
    const existing = this.musicSourceMap.get(el);
    if (existing) {
      // Never route through a dead node created by a previous closed AudioContext
      if (existing.ctx === this.ctx) return;
      return;
    }
    try {
      const src = this.ctx.createMediaElementSource(el);
      src.connect(this.musicBus ?? this.masterGain!);
      this.musicSourceMap.set(el, { ctx: this.ctx, node: src });
      // musicBus now controls mute/volume/duck/fade so keep element full & unmuted
      el.muted = false;
      el.volume = 1;
      this.lastAppliedMusicGain = -1;
      this.applyMusicDuckVolume();
    } catch {
      // Element may already be bound or cross-origin restricted; leave direct element playback intact
    }
  }

  /** Rebuilds the MediaRecorder destination tap if its track ended or disconnected. */
  private ensureRecordDest(): MediaStreamAudioDestinationNode | null {
    if (!this.ctx || !this.limiter || typeof this.ctx.createMediaStreamDestination !== 'function') {
      return null;
    }
    const existing = this.recordDest;
    const hasLiveTrack = existing
      ? existing.stream.getAudioTracks().some((t) => t.readyState === 'live')
      : false;
    if (existing && hasLiveTrack) {
      return existing;
    }
    try {
      if (existing) {
        try {
          this.limiter.disconnect(existing);
        } catch {
          // ignore if already disconnected
        }
      }
      const nextDest = this.ctx.createMediaStreamDestination();
      this.limiter.connect(nextDest);
      this.recordDest = nextDest;
      if (this.recordKeepaliveOsc) {
        try {
          this.recordKeepaliveOsc.stop();
          this.recordKeepaliveOsc.disconnect();
          this.recordKeepaliveGain?.disconnect();
        } catch {
          // ignore
        }
        this.recordKeepaliveOsc = null;
        this.recordKeepaliveGain = null;
      }
      return nextDest;
    } catch {
      return existing;
    }
  }

  /**
   * Resilient recovery helper called after file downloads, tab focus/visibility changes,
   * recording stops, and by a lightweight watchdog so audio never stays stuck muted or suspended.
   */
  public ensureRunning(): void {
    this.unlock();
    this.resumeIfSuspended();
    if (this.speechDuckUntil > 0 && performance.now() >= this.speechDuckUntil) {
      this.speechDuckUntil = 0;
    }
    this.syncBusGains();
    this.ensureRecordDest();
    // Restart cached Web Audio buffer music seamlessly if AudioContext was closed/recreated
    if (this.musicBufferPlaying && !this.musicBufferSource && this.musicBufferUrl) {
      const cached = this.musicBufferCache.get(this.musicBufferUrl);
      if (cached) {
        this.startMusicBufferNode(
          cached,
          this.musicBufferUrl,
          this.musicBufferOffsetSec,
          this.musicBufferLoop,
          this.musicBufferOnEnded ?? undefined,
        );
      }
    }
    if (this.musicEl && this.musicSourceMap.get(this.musicEl)?.ctx === this.ctx) {
      if (this.musicEl.muted) this.musicEl.muted = false;
      if (this.musicEl.volume !== 1) this.musicEl.volume = 1;
    }
  }

  private scheduleSpeechDuck(durationMs: number): void {
    this.speechDuckUntil = performance.now() + durationMs;
    if (this.speechDuckTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.speechDuckTimer);
      this.speechDuckTimer = null;
    }
    if (typeof window !== 'undefined') {
      this.speechDuckTimer = window.setTimeout(() => {
        this.speechDuckTimer = null;
        if (performance.now() >= this.speechDuckUntil) {
          this.speechDuckUntil = 0;
          this.syncBusGains();
        }
      }, durationMs + 60);
    }
    this.applyMusicDuckVolume();
  }

  /**
   * Returns live audio tracks capturing the full mixed studio audio graph
   * (engine, SFX, screams, chimes, fireworks, birthday song, ambient, local playlist music)
   * for muxing into MediaRecorder MP4/WebM streams.
   * When `clone` is true, each MediaRecorder receives an isolated cloned track that can be
   * safely stopped on `onstop` without killing the shared recording destination.
   */
  public getRecordingAudioTracks(clone = false): MediaStreamTrack[] {
    this.ensureRunning();
    const dest = this.ensureRecordDest();
    if (!dest) return [];
    const live = dest.stream.getAudioTracks().filter((t) => t.readyState === 'live');
    if (!clone) return live;
    return live.map((t) => {
      try {
        return t.clone();
      } catch {
        return t;
      }
    });
  }

  /**
   * Engages a sub-audible keepalive signal on the recording tap while MediaRecorder runs
   * so Chromium/Firefox never collapse or drop the audio track during brief quiet moments.
   */
  public setRecordingActive(active: boolean): void {
    if (active) {
      this.unlock();
      if (this.getAiSfxCount() === 0) {
        void this.loadAiSfxPack(false);
      }
      if (this.ctx && this.recordDest && !this.recordKeepaliveOsc) {
        try {
          const osc = this.ctx.createOscillator();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.value = 18;
          g.gain.value = 0.00004; // completely inaudible, keeps Opus/AAC frames alive
          osc.connect(g);
          g.connect(this.recordDest);
          osc.start();
          this.recordKeepaliveOsc = osc;
          this.recordKeepaliveGain = g;
        } catch {
          // ignore
        }
      }
    } else if (this.recordKeepaliveOsc) {
      try {
        this.recordKeepaliveOsc.stop();
        this.recordKeepaliveOsc.disconnect();
        this.recordKeepaliveGain?.disconnect();
      } catch {
        // ignore
      }
      this.recordKeepaliveOsc = null;
      this.recordKeepaliveGain = null;
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.syncBusGains();
    if (this.musicEl && !this.musicSourceMap.has(this.musicEl)) {
      this.musicEl.muted = muted;
    }
  }

  public setVolumes(opts: {
    master?: number;
    engine?: number;
    sfx?: number;
    ambient?: number;
    music?: number;
  }): void {
    if (opts.engine !== undefined) this.engineVol = opts.engine;
    if (opts.sfx !== undefined) this.sfxVol = opts.sfx;
    if (opts.ambient !== undefined) {
      this.ambientVol = opts.ambient;
      if (this.ambientGain && this.ctx) {
        const target = this.ambientAllowed ? this.ambientVol * 0.09 : 0;
        this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
      }
    }
    if (opts.music !== undefined) {
      this.musicVol = clampVolumeUnit(opts.music);
    }
    if (opts.master !== undefined) {
      this.masterVol = clampVolumeUnit(opts.master);
    }
    this.syncBusGains();
  }

  public setMusicFade(fade: number): void {
    this.musicFade = clampVolumeUnit(fade);
    this.applyMusicDuckVolume();
  }

  private syncBusGains(): void {
    const { gameGain } = computeIndependentBusGains({
      muted: this.muted,
      gameVolume: this.masterVol,
      musicVolume: this.musicVol,
      speechDucking: this.isSpeechDucking(),
    });
    if (this.masterGain && this.ctx) {
      if (Math.abs(this.lastAppliedMasterGain - gameGain) > 0.001) {
        this.lastAppliedMasterGain = gameGain;
        this.masterGain.gain.setTargetAtTime(gameGain, this.ctx.currentTime, 0.04);
      }
    }
    this.applyMusicDuckVolume();
  }

  public setAutoDucking(enabled: boolean): void {
    this.autoDucking = enabled;
    this.applyMusicDuckVolume();
  }

  public setMusicPlaying(playing: boolean): void {
    this.musicPlaying = playing;
  }

  private isSpeechDucking(): boolean {
    return this.autoDucking && performance.now() < this.speechDuckUntil;
  }

  private getDuckFactor(): number {
    return computeDuckFactors({
      autoDucking: this.autoDucking,
      musicPlaying: this.musicPlaying,
      speechDucking: this.isSpeechDucking(),
    }).sfx;
  }

  private getEngineDuckFactor(): number {
    return computeDuckFactors({
      autoDucking: this.autoDucking,
      musicPlaying: this.musicPlaying,
      speechDucking: this.isSpeechDucking(),
    }).engine;
  }

  private getChimeDuckFactor(): number {
    return computeDuckFactors({
      autoDucking: this.autoDucking,
      musicPlaying: this.musicPlaying,
      speechDucking: this.isSpeechDucking(),
    }).chime;
  }

  private getDriveCurve(amount: number): Float32Array<ArrayBuffer> {
    const key = Math.max(0, Math.round(amount));
    const existing = this.driveCurves.get(key);
    if (existing) return existing;
    const samples = 1024;
    const curve = new Float32Array(new ArrayBuffer(samples * 4));
    const k = Math.max(1, key);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
    }
    this.driveCurves.set(key, curve);
    return curve;
  }

  private getChannelBus(channel: AudioChannel): AudioNode {
    switch (channel) {
      case 'engine':
        return this.engineBus ?? this.masterGain!;
      case 'siren':
        return this.sirenBus ?? this.sfxGainNode ?? this.masterGain!;
      case 'vocal_reaction':
        return this.vocalBus ?? this.sfxGainNode ?? this.masterGain!;
      case 'movement_step':
        return this.stepBus ?? this.sfxGainNode ?? this.masterGain!;
      case 'edu_quiz':
        return this.eduBus ?? this.sfxGainNode ?? this.masterGain!;
      case 'world_sfx':
        return this.worldSfxBus ?? this.sfxGainNode ?? this.masterGain!;
      case 'music':
        return this.musicBus ?? this.limiter ?? this.masterGain!;
      case 'ui':
        return this.sfxGainNode ?? this.masterGain!;
    }
  }

  public getSandboxScope(): AudioSandboxScope {
    return this.sandboxScope;
  }

  public isChannelAllowed(channel: AudioChannel): boolean {
    if (this.activeAudioPolicy) {
      return isModeAudioChannelAllowed(this.activeAudioPolicy, channel);
    }
    return isChannelAllowedInScope(this.sandboxScope, channel);
  }

  private scheduleScopedTimer(channel: AudioChannel, fn: () => void, delayMs: number): void {
    if (typeof window === 'undefined') return;
    const id = window.setTimeout(() => {
      const list = this.sandboxTimers.get(channel);
      if (list) {
        const idx = list.indexOf(id);
        if (idx >= 0) list.splice(idx, 1);
      }
      if (!this.isChannelAllowed(channel)) return;
      fn();
    }, delayMs);
    const list = this.sandboxTimers.get(channel) ?? [];
    list.push(id);
    this.sandboxTimers.set(channel, list);
  }

  public clearChannelTimers(channel: AudioChannel): void {
    const list = this.sandboxTimers.get(channel);
    if (!list || list.length === 0) return;
    if (typeof window !== 'undefined') {
      for (const id of list) {
        window.clearTimeout(id);
      }
    }
    this.sandboxTimers.set(channel, []);
  }

  private clearAllSandboxTimers(): void {
    if (typeof window !== 'undefined') {
      for (const list of this.sandboxTimers.values()) {
        for (const id of list) {
          window.clearTimeout(id);
        }
      }
    }
    this.sandboxTimers.clear();
  }

  /**
   * Switches the active Audio Sandbox scope.
   * Immediately snaps blocked channel sub-bus GainNodes to 0 (hard silence in ~12ms)
   * and cancels all pending delayed timers on blocked channels so ZERO audio leaks across modes.
   */
  public setSandboxScope(scope: AudioSandboxScope): void {
    const prev = this.sandboxScope;
    this.activeAudioPolicy = null;
    this.sandboxScope = scope;
    const now = this.ctx?.currentTime ?? 0;

    const applyBus = (bus: GainNode | null, ch: AudioChannel) => {
      const allowed = isChannelAllowedInScope(scope, ch);
      if (!allowed) {
        this.clearChannelTimers(ch);
      }
      if (bus && this.ctx) {
        bus.gain.cancelScheduledValues(now);
        if (allowed) {
          bus.gain.setTargetAtTime(1, now, 0.018);
        } else {
          bus.gain.setTargetAtTime(0, now, 0.012);
        }
      }
    };

    applyBus(this.engineBus, 'engine');
    applyBus(this.sirenBus, 'siren');
    applyBus(this.vocalBus, 'vocal_reaction');
    applyBus(this.worldSfxBus, 'world_sfx');
    applyBus(this.stepBus, 'movement_step');
    applyBus(this.eduBus, 'edu_quiz');

    // If engine is blocked, also hard-zero individual engine synth gains & release horn
    if (!isChannelAllowedInScope(scope, 'engine') && this.ctx) {
      this.engineGain?.gain.setTargetAtTime(0, now, 0.015);
      this.engineWhineGain?.gain.setTargetAtTime(0, now, 0.015);
      this.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.015);
      this.prevEngineSpeedAbs = 0;
    }
    if (prev !== scope && !isChannelAllowedInScope(scope, 'edu_quiz')) {
      this.stopEduVoices();
    }
    if (prev !== scope && (scope === 'paused' || scope === 'editor')) {
      this.setHorn(false);
    }
  }

  /**
   * Enforces a data-driven JSON `ModeAudioPolicy` directly at the Web Audio sub-bus level,
   * including silencing ambient wind (`ambientGain`) whenever `ambientWind` is false.
   */
  public applyModeAudioPolicy(policy: ModeAudioPolicy): void {
    const prevEdu = this.activeAudioPolicy?.eduQuiz ?? isChannelAllowedInScope(this.sandboxScope, 'edu_quiz');
    this.activeAudioPolicy = policy;
    this.ambientAllowed = Boolean(policy.ambientWind);
    const now = this.ctx?.currentTime ?? 0;

    const applyBus = (bus: GainNode | null, ch: AudioChannel) => {
      const allowed = isModeAudioChannelAllowed(policy, ch);
      if (!allowed) {
        this.clearChannelTimers(ch);
      }
      if (bus && this.ctx) {
        bus.gain.cancelScheduledValues(now);
        bus.gain.setTargetAtTime(allowed ? 1 : 0, now, allowed ? 0.018 : 0.012);
      }
    };

    applyBus(this.engineBus, 'engine');
    applyBus(this.sirenBus, 'siren');
    applyBus(this.vocalBus, 'vocal_reaction');
    applyBus(this.worldSfxBus, 'world_sfx');
    applyBus(this.stepBus, 'movement_step');
    applyBus(this.eduBus, 'edu_quiz');

    if (this.ambientGain && this.ctx) {
      this.ambientGain.gain.cancelScheduledValues(now);
      const targetAmbient = this.ambientAllowed ? this.ambientVol * 0.09 : 0;
      this.ambientGain.gain.setTargetAtTime(targetAmbient, now, 0.04);
    }

    if (!policy.engine) {
      if (this.ctx) {
        this.engineGain?.gain.setTargetAtTime(0, now, 0.012);
        this.engineWhineGain?.gain.setTargetAtTime(0, now, 0.012);
        this.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.012);
      }
      this.stopRealEngineLoop(false);
      this.prevEngineSpeedAbs = 0;
      this.setHorn(false);
    }
    if (prevEdu && !policy.eduQuiz) {
      this.stopEduVoices();
    }
  }

  /**
   * Hard-flushes every transient sound, pending timer, engine synth gain, horn,
   * siren/footstep cooldown cache, and edu voice on Exclusive Mode transitions.
   */
  public flushAllTransientAudio(): void {
    this.clearAllSandboxTimers();
    this.stopEduVoices();
    this.setHorn(false);
    const now = this.ctx?.currentTime ?? 0;
    if (this.ctx) {
      this.engineGain?.gain.cancelScheduledValues(now);
      this.engineGain?.gain.setTargetAtTime(0, now, 0.01);
      this.engineWhineGain?.gain.cancelScheduledValues(now);
      this.engineWhineGain?.gain.setTargetAtTime(0, now, 0.01);
      this.engineNoiseGain?.gain.cancelScheduledValues(now);
      this.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.01);
    }
    this.stopRealEngineLoop(true);
    this.prevEngineSpeedAbs = 0;
    this.lastEnginePulseAt = 0;
    this.lastAirBrakeAt = 0;
    this.lastTrailerRattleAt = 0;
    this.lastMovingSirenAt.clear();
    this.lastStepAtByAsset.clear();
    this.stepSideToggle.clear();
    this.lastVocalAtByKind = {};
  }

  private stopEduVoices(): void {
    for (const node of this.activeEduVoiceNodes) {
      try {
        node.stop();
        node.disconnect();
      } catch {
        // already stopped
      }
    }
    this.activeEduVoiceNodes.clear();
  }

  /** Stops all active Tebak Suara / quiz voice buffers & pending clue timers immediately. */
  public stopGuessSoundAudio(): void {
    this.clearChannelTimers('edu_quiz');
    this.stopEduVoices();
  }

  private sendEcho(source: AudioNode, mix: number, channel: AudioChannel = 'ui'): GainNode | null {
    if (!this.ctx || !this.echoInput || mix <= 0.01) return null;
    if (!this.isChannelAllowed(channel)) return null;
    const send = this.ctx.createGain();
    send.gain.value = Math.min(0.9, mix);
    source.connect(send);
    send.connect(this.echoInput);
    return send;
  }

  private getNoiseBuffer(): AudioBuffer | null {
    if (!this.ctx) return null;
    if (!this.noiseBuffer) {
      const nLen = Math.floor(this.ctx.sampleRate * 1.5);
      this.noiseBuffer = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const ch = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < nLen; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
    }
    return this.noiseBuffer;
  }

  private triggerSubKick(startHz: number, endHz: number, durSec: number, peakGain: number, driveAmount = 22): void {
    if (!this.ctx || !this.masterGain || !this.isChannelAllowed('world_sfx')) return;
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus('world_sfx');
    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(Math.max(30, startHz), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), now + Math.max(0.04, durSec * 0.85));
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    if (driveAmount > 0) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.getDriveCurve(driveAmount);
      shaper.oversample = '2x';
      osc.connect(shaper);
      shaper.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + durSec + 0.03);
  }

  private triggerNoiseBurst(
    filterType: BiquadFilterType,
    startHz: number,
    endHz: number,
    q: number,
    durSec: number,
    peakGain: number,
    echoMix = 0,
    driveAmount = 0,
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const buf = this.getNoiseBuffer();
    if (!buf) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const maxOffset = Math.max(0, buf.duration - durSec - 0.05);
    const offset = maxOffset > 0 ? Math.random() * maxOffset : 0;
    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, startHz), now);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, endHz), now + Math.max(0.03, durSec));
    filter.Q.value = q;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(peakGain, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.001, now + durSec);
    src.connect(filter);
    if (driveAmount > 0) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.getDriveCurve(driveAmount);
      shaper.oversample = '2x';
      filter.connect(shaper);
      shaper.connect(gain);
    } else {
      filter.connect(gain);
    }
    gain.connect(bus);
    if (echoMix > 0) this.sendEcho(gain, echoMix);
    src.start(now, offset, durSec + 0.03);
  }

  private applyMusicDuckVolume(): void {
    const { musicGain } = computeIndependentBusGains({
      muted: this.muted,
      gameVolume: this.masterVol,
      musicVolume: this.musicVol,
      speechDucking: this.isSpeechDucking(),
    });
    const effective = clampVolumeUnit(musicGain * this.musicFade);
    const boundToCurrentCtx = Boolean(this.musicEl && this.musicSourceMap.get(this.musicEl)?.ctx === this.ctx);
    if (this.musicBus && this.ctx) {
      if (Math.abs(this.lastAppliedMusicGain - effective) > 0.001) {
        this.lastAppliedMusicGain = effective;
        this.musicBus.gain.setTargetAtTime(effective, this.ctx.currentTime, 0.03);
      }
    }
    if (boundToCurrentCtx && this.musicEl) {
      if (this.musicEl.volume !== 1) this.musicEl.volume = 1;
      return;
    }
    if (this.musicEl && !this.musicSourceMap.has(this.musicEl)) {
      if (Math.abs(this.musicEl.volume - effective) > 0.001) {
        this.musicEl.volume = effective;
      }
    }
  }

  public setEngineClass(cls: EngineSoundClass): void {
    this.setEngineAsset(null, cls);
  }

  /** Set the active vehicle assetId + fallback class so oscillator timbre matches each exact vehicle. */
  public setEngineAsset(assetId: string | null | undefined, cls: EngineSoundClass): void {
    this.currentClass = cls;
    this.currentAssetId = assetId ?? null;
    if (!this.engineOsc || !this.engineSubOsc || !this.engineFilter) return;
    const profile = resolveVehicleMovementSound(this.currentAssetId, cls);
    this.engineOsc.type = profile.oscType;
    this.engineSubOsc.type = profile.subOscType;
    this.engineFilter.Q.value = profile.filterQ;
  }

  private playVehiclePulse(
    kind: string,
    speedRatio: number,
    assetId: string | null,
    channel: AudioChannel = 'engine',
  ): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted || !this.isChannelAllowed(channel)) return;
    const bus = this.getChannelBus(channel);
    const now = this.ctx.currentTime;
    const duck = channel === 'edu_quiz' ? this.getChimeDuckFactor() : this.getEngineDuckFactor();
    if (kind === 'tracks') {
      // Metallic tank track clatter
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 760 + Math.random() * 280;
      filt.Q.value = 3.2;
      const g = this.ctx.createGain();
      const peak = (0.045 + speedRatio * 0.055) * this.engineVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.006);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
      src.connect(filt);
      filt.connect(g);
      g.connect(bus);
      src.start(now, Math.random() * 0.8, 0.07);
    } else if (kind === 'rotor') {
      // Helicopter blade "wop-wop" chop
      const osc = this.ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(68 + speedRatio * 20, now);
      osc.frequency.exponentialRampToValueAtTime(36, now + 0.085);
      const g = this.ctx.createGain();
      const peak = (0.095 + speedRatio * 0.08) * this.engineVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.012);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.09);
      osc.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'chug') {
      // Diesel tractor / prop-plane piston cylinder chug
      const isProp = assetId === 'prop_plane';
      const osc = this.ctx.createOscillator();
      osc.type = isProp ? 'sawtooth' : 'square';
      const startHz = isProp ? 95 + speedRatio * 48 : 54 + speedRatio * 28;
      osc.frequency.setValueAtTime(startHz, now);
      osc.frequency.exponentialRampToValueAtTime(startHz * 0.55, now + (isProp ? 0.045 : 0.075));
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = isProp ? 460 : 210;
      const g = this.ctx.createGain();
      const peak = (isProp ? 0.042 : 0.065) * this.engineVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.008);
      g.gain.exponentialRampToValueAtTime(0.001, now + (isProp ? 0.05 : 0.085));
      osc.connect(filt);
      filt.connect(g);
      g.connect(bus);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (kind === 'boat_wake') {
      // Soft sea splash / bow wake whoosh
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.setValueAtTime(420 + speedRatio * 340, now);
      filt.frequency.exponentialRampToValueAtTime(240, now + 0.28);
      filt.Q.value = 0.7;
      const g = this.ctx.createGain();
      const peak = (0.048 + speedRatio * 0.055) * this.engineVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.06);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(filt);
      filt.connect(g);
      g.connect(bus);
      src.start(now, Math.random() * 0.6, 0.38);
    } else if (kind === 'exhaust_crackle' && speedRatio > 0.32 && Math.random() < 0.45) {
      // Subtle sport/supercar/motor/monster exhaust pop
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = assetId === 'gank_motor' ? 1150 : 640 + Math.random() * 340;
      filt.Q.value = 2.1;
      const g = this.ctx.createGain();
      const peak = (0.038 + speedRatio * 0.03) * this.engineVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.045);
      src.connect(filt);
      filt.connect(g);
      g.connect(bus);
      src.start(now, Math.random() * 0.8, 0.06);
    } else if (kind === 'air_brake') {
      // Bus / heavy truck compressed air-brake hiss
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 1800;
      const g = this.ctx.createGain();
      const peak = 0.065 * this.sfxVol * duck;
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(peak, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
      src.connect(filt);
      filt.connect(g);
      g.connect(bus);
      src.start(now, Math.random() * 0.5, 0.38);
    }
  }

  private stopRealEngineLoop(immediate = false): void {
    const src = this.realEngineLoopSource;
    const g = this.realEngineLoopGain;
    this.realEngineLoopSource = null;
    this.realEngineLoopGain = null;
    this.realEngineLoopAssetId = null;
    if (!src) return;
    try {
      if (g && this.ctx && !immediate) {
        const now = this.ctx.currentTime;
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

  public updateEngine(active: boolean, speedAbs: number, maxSpeed: number): void {
    if (!this.started || !this.ctx || !this.engineGain || !this.engineOsc || !this.engineSubOsc || !this.engineFilter) {
      return;
    }
    const now = this.ctx.currentTime;
    const allowEngine =
      active &&
      !this.muted &&
      this.engineVol > 0.001 &&
      Math.abs(speedAbs) >= 0.25 &&
      this.isChannelAllowed('engine');
    if (!allowEngine) {
      this.engineGain.gain.setTargetAtTime(0, now, 0.06);
      this.engineWhineGain?.gain.setTargetAtTime(0, now, 0.06);
      this.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.06);
      this.stopRealEngineLoop(false);
      this.prevEngineSpeedAbs = 0;
      return;
    }
    const profile = resolveVehicleMovementSound(this.currentAssetId, this.currentClass);
    const p = computeVehicleAudioParams(profile, speedAbs, maxSpeed);
    const duck = this.getEngineDuckFactor();

    // Prefer self-contained Entity Bundle audio when migrated (strictly no legacy cross-fallback!)
    const migratedEngineUrl =
      this.currentAssetId && hasEntityBundle(this.currentAssetId)
        ? getEntityAudioUrl(this.currentAssetId, 'engine')
        : null;
    const realKey =
      this.currentAssetId && !hasEntityBundle(this.currentAssetId)
        ? normalizeSfxFolderKey(`kendaraan_sfx/${this.currentAssetId}`)
        : '';
    const migratedEngineBuf = migratedEngineUrl ? this.entityBuffers.get(migratedEngineUrl) : undefined;
    const realPool = migratedEngineBuf
      ? [migratedEngineBuf]
      : realKey
        ? this.sfxBuffers.get(realKey)
        : undefined;
    const isEmergencySirenVehicle = Boolean(profile.sirenKind);
    if (realPool && realPool.length > 0 && this.engineBus && !isEmergencySirenVehicle) {
      // Silence synthetic oscillators completely whenever a real MP3 recording exists!
      this.engineGain.gain.setTargetAtTime(0, now, 0.03);
      this.engineWhineGain?.gain.setTargetAtTime(0, now, 0.03);
      this.engineNoiseGain?.gain.setTargetAtTime(0, now, 0.03);

      if (this.realEngineLoopAssetId !== this.currentAssetId || !this.realEngineLoopSource || !this.realEngineLoopGain) {
        this.stopRealEngineLoop(true);
        const buf = realPool[0];
        const src = this.ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        // Loop gently over the main body of the recording
        if (buf.duration > 0.6) {
          src.loopStart = 0.08;
          src.loopEnd = Math.max(0.4, buf.duration - 0.14);
        }
        const g = this.ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        src.connect(g);
        g.connect(this.engineBus);
        try {
          src.start(now, Math.min(0.08, buf.duration * 0.1));
          this.realEngineLoopSource = src;
          this.realEngineLoopGain = g;
          this.realEngineLoopAssetId = this.currentAssetId;
        } catch {
          // ignore
        }
      }

      if (this.realEngineLoopSource && this.realEngineLoopGain) {
        const rate = 0.74 + Math.min(1.0, p.ratio) * 0.58;
        const speedFade = Math.min(1, (Math.abs(speedAbs) - 0.25) / 1.4);
        const targetGain = Math.min(0.85, (0.24 + Math.min(1.0, p.ratio) * 0.42) * speedFade) * this.engineVol * duck;
        this.realEngineLoopSource.playbackRate.setTargetAtTime(rate, now, 0.09);
        this.realEngineLoopGain.gain.setTargetAtTime(Math.max(0, targetGain), now, 0.08);
      }

      this.prevEngineSpeedAbs = speedAbs;
      this.applyMusicDuckVolume();
      return;
    }

    // Emergency vehicles (ambulance/police/fire_truck) rely on their real siren MP3 in tickMovingSiren
    if (isEmergencySirenVehicle) {
      this.stopRealEngineLoop(false);
    } else if (this.realEngineLoopSource) {
      this.stopRealEngineLoop(false);
    }

    this.engineOsc.frequency.setTargetAtTime(p.freq, now, 0.06);
    this.engineSubOsc.frequency.setTargetAtTime(p.subFreq, now, 0.06);
    this.engineFilter.frequency.setTargetAtTime(p.filterFreq, now, 0.06);
    this.engineFilter.Q.value = profile.filterQ;
    this.engineGain.gain.setTargetAtTime(Math.max(0, p.gain * this.engineVol * duck * (isEmergencySirenVehicle ? 0.35 : 1)), now, 0.07);

    if (this.engineWhineOsc && this.engineWhineGain) {
      if (p.whineGain > 0.001) {
        this.engineWhineOsc.frequency.setTargetAtTime(p.whineFreq, now, 0.07);
        this.engineWhineGain.gain.setTargetAtTime(p.whineGain * this.engineVol * duck, now, 0.08);
      } else {
        this.engineWhineGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    if (this.engineNoiseFilter && this.engineNoiseGain) {
      if (p.noiseGain > 0.001) {
        this.engineNoiseFilter.frequency.setTargetAtTime(p.noiseFreq, now, 0.08);
        this.engineNoiseFilter.Q.value = profile.noiseQ ?? 0.9;
        this.engineNoiseGain.gain.setTargetAtTime(p.noiseGain * this.engineVol * duck, now, 0.08);
      } else {
        this.engineNoiseGain.gain.setTargetAtTime(0, now, 0.08);
      }
    }

    // Air-brake hiss when heavy bus/truck/fire_truck decelerates sharply toward low speed
    if (
      profile.pulseKind === 'air_brake' &&
      this.prevEngineSpeedAbs > 5.2 &&
      speedAbs < 2.2 &&
      now - this.lastAirBrakeAt > 2.4
    ) {
      this.lastAirBrakeAt = now;
      this.playVehiclePulse('air_brake', p.ratio, this.currentAssetId);
    }

    // Rhythmic signature pulse (tank tracks, helicopter rotor, tractor/prop chug, boat wake, exhaust crackle)
    if (
      profile.pulseKind !== 'none' &&
      profile.pulseKind !== 'air_brake' &&
      (speedAbs > 0.35 || profile.pulseKind === 'rotor') &&
      now - this.lastEnginePulseAt >= p.pulseIntervalSec
    ) {
      this.lastEnginePulseAt = now;
      this.playVehiclePulse(profile.pulseKind, p.ratio, this.currentAssetId);
    }

    this.prevEngineSpeedAbs = speedAbs;
    this.applyMusicDuckVolume();
  }

  /** Subtle rolling rattle for hitched trailers (cargo_trailer, farm_trailer). */
  public playTrailerRattle(assetId: string, speedAbs: number): void {
    if (this.eduCleanAudioMode || speedAbs < 0.8 || this.muted || !this.isChannelAllowed('world_sfx')) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const interval = Math.max(0.22, 0.62 - Math.min(1, speedAbs / 18) * 0.36);
    if (now - this.lastTrailerRattleAt < interval) return;
    this.lastTrailerRattleAt = now;
    const isWood = assetId === 'farm_trailer';
    const bus = this.getChannelBus('world_sfx');
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filt = this.ctx.createBiquadFilter();
    filt.type = 'bandpass';
    filt.frequency.value = isWood ? 360 + Math.random() * 140 : 880 + Math.random() * 320;
    filt.Q.value = isWood ? 1.8 : 3.0;
    const g = this.ctx.createGain();
    const peak = (0.025 + Math.min(1, speedAbs / 18) * 0.03) * this.sfxVol * this.getEngineDuckFactor();
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(peak, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.001, now + (isWood ? 0.08 : 0.055));
    src.connect(filt);
    filt.connect(g);
    g.connect(bus);
    src.start(now, Math.random() * 0.7, 0.1);
  }

  /** Plays a unique, speed-responsive footstep / hoof / paw sound for any moving character or animal. */
  public tickMovementStep(
    assetId: string,
    speedAbs: number,
    maxSpeed: number,
    clockSec: number,
    channel: AudioChannel = 'movement_step',
  ): void {
    if (speedAbs < 0.35 || this.muted || !this.isChannelAllowed(channel)) return;
    const profile = resolveStepSoundProfile(assetId);
    if (!profile) return;
    const interval = resolveStepIntervalSec(profile, speedAbs, maxSpeed);
    const lastAt = this.lastStepAtByAsset.get(assetId) ?? -99;
    if (clockSec - lastAt < interval) return;
    this.lastStepAtByAsset.set(assetId, clockSec);
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus(channel);
    const duck = channel === 'edu_quiz' ? this.getChimeDuckFactor() : this.getEngineDuckFactor();
    const stepIdx = (this.stepSideToggle.get(assetId) ?? 0) + 1;
    this.stepSideToggle.set(assetId, stepIdx);
    const pitchJitter = stepIdx % 2 === 0 ? 1.0 : 1.08;
    const speedBoost = 0.78 + Math.min(1, speedAbs / Math.max(3, maxSpeed)) * 0.35;

    // Primary footstep / hoof body impact
    const osc = this.ctx.createOscillator();
    osc.type = profile.bodyType;
    osc.frequency.setValueAtTime(profile.bodyFreq * pitchJitter, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, profile.bodyFreqEnd * pitchJitter), now + profile.bodyDurSec);
    const bodyG = this.ctx.createGain();
    const bodyPeak = profile.bodyGain * speedBoost * this.sfxVol * duck;
    bodyG.gain.setValueAtTime(0.001, now);
    bodyG.gain.linearRampToValueAtTime(bodyPeak, now + 0.006);
    bodyG.gain.exponentialRampToValueAtTime(0.001, now + profile.bodyDurSec + 0.015);
    osc.connect(bodyG);
    bodyG.connect(bus);
    osc.start(now);
    osc.stop(now + profile.bodyDurSec + 0.025);

    // Optional signature accent layer (electric spark, lantern bell, aurora crystal, servo whirr, horse clop)
    if (profile.accentFreq && profile.accentDurSec && profile.accentGain) {
      const aOsc = this.ctx.createOscillator();
      aOsc.type = profile.accentType ?? 'sine';
      aOsc.frequency.setValueAtTime(profile.accentFreq * pitchJitter, now);
      aOsc.frequency.exponentialRampToValueAtTime(
        Math.max(20, (profile.accentFreqEnd ?? profile.accentFreq) * pitchJitter),
        now + profile.accentDurSec,
      );
      const aG = this.ctx.createGain();
      const aPeak = profile.accentGain * speedBoost * this.sfxVol * duck;
      aG.gain.setValueAtTime(0.001, now);
      aG.gain.linearRampToValueAtTime(aPeak, now + 0.005);
      aG.gain.exponentialRampToValueAtTime(0.001, now + profile.accentDurSec + 0.02);
      aOsc.connect(aG);
      aG.connect(bus);
      aOsc.start(now);
      aOsc.stop(now + profile.accentDurSec + 0.03);
    }

    // Filtered ground-contact noise texture (boot crunch, paw scrape, hoof dirt)
    if (this.noiseBuffer && profile.noiseGain > 0.001) {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = profile.noiseFreq * (0.94 + Math.random() * 0.14);
      filt.Q.value = profile.noiseQ;
      const nG = this.ctx.createGain();
      const nPeak = profile.noiseGain * speedBoost * this.sfxVol * duck;
      nG.gain.setValueAtTime(0.001, now);
      nG.gain.linearRampToValueAtTime(nPeak, now + 0.004);
      nG.gain.exponentialRampToValueAtTime(0.001, now + profile.noiseDurSec);
      src.connect(filt);
      filt.connect(nG);
      nG.connect(bus);
      src.start(now, Math.random() * 0.8, profile.noiseDurSec + 0.02);
    }

    // Horse gallop adds a fast trailing second hoof-clop ("klo-tok")
    if (profile.style === 'horse_gallop' && speedAbs > 2.2) {
      const d = Math.max(0.055, interval * 0.34);
      const hOsc = this.ctx.createOscillator();
      hOsc.type = 'triangle';
      hOsc.frequency.setValueAtTime(profile.bodyFreq * 0.86, now + d);
      hOsc.frequency.exponentialRampToValueAtTime(98, now + d + 0.05);
      const hG = this.ctx.createGain();
      hG.gain.setValueAtTime(0.001, now + d);
      hG.gain.linearRampToValueAtTime(bodyPeak * 0.68, now + d + 0.005);
      hG.gain.exponentialRampToValueAtTime(0.001, now + d + 0.055);
      hOsc.connect(hG);
      hG.connect(bus);
      hOsc.start(now + d);
      hOsc.stop(now + d + 0.065);
    }
  }

  /** Periodic real emergency siren recording while an ambulance, police car, or fire truck is actively moving. */
  public tickMovingSiren(kind: 'police_car' | 'fire_truck' | 'ambulance', clockSec: number, urgent = false): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('siren')) return;
    const minInterval = urgent ? 2.5 : 3.4;
    const lastAt = this.lastMovingSirenAt.get(kind) ?? -99;
    if (clockSec - lastAt < minInterval) return;
    this.lastMovingSirenAt.set(kind, clockSec);
    // Migrated Entity Bundle siren: strict isolated playback (zero legacy/synth cross-fallback!)
    if (hasEntityBundle(kind)) {
      this.playEntitySlotAudio(kind, 'siren', {
        gain: urgent ? 0.85 : 0.62,
        rate: 1.0,
        echoMix: 0.06,
        channel: 'siren',
      });
      return;
    }
    // Prefer REAL recorded siren MP3 from `public/sfx/kendaraan_sfx/<kind>/`
    if (
      this.playSfxFromFolders([`kendaraan_sfx/${kind}`], {
        gain: urgent ? 0.85 : 0.62,
        rateMin: 1.0,
        rateMax: 1.0,
        echoMix: 0.06,
        channel: 'siren',
      })
    ) {
      return;
    }
    this.playSirenPulse(kind, urgent ? 1.0 : 0.72);
  }

  public setHorn(on: boolean): void {
    if (on) {
      this.unlock();
      if (!this.ctx || !this.masterGain || this.hornOsc) return;
      const bus = this.sfxGainNode ?? this.masterGain;
      const osc = this.ctx.createOscillator();
      const osc2 = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      const isHeavy = this.currentClass === 'truck' || this.currentClass === 'tractor';
      osc.type = isHeavy ? 'sawtooth' : 'square';
      osc2.type = isHeavy ? 'sawtooth' : 'triangle';
      osc.frequency.value = isHeavy ? 174 : 392;
      osc2.frequency.value = isHeavy ? 218 : 493.88;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = isHeavy ? 960 : 1850;
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.getDriveCurve(isHeavy ? 26 : 14);
      gain.gain.value = 0.28 * this.sfxVol;
      osc.connect(filter);
      osc2.connect(filter);
      filter.connect(shaper);
      shaper.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.24);
      osc.start();
      osc2.start();
      this.hornOsc = osc;
      this.hornGain = gain;
      (osc as unknown as { _pair?: OscillatorNode })._pair = osc2;
    } else if (this.hornOsc && this.hornGain && this.ctx) {
      try {
        const pair = (this.hornOsc as unknown as { _pair?: OscillatorNode })._pair;
        this.hornGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.02);
        this.hornOsc.stop(this.ctx.currentTime + 0.08);
        pair?.stop(this.ctx.currentTime + 0.08);
      } catch {
        // ignore
      }
      this.hornOsc = null;
      this.hornGain = null;
    }
  }

  public playImpact(strength = 0.6): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('world_sfx')) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const s = Math.max(0.25, Math.min(1, strength));
    const vol = s * this.sfxVol * this.getDuckFactor();
    this.triggerSubKick(155 * (0.9 + Math.random() * 0.2), 28, 0.24, Math.min(0.68, 0.56 * vol), 34);
    if (this.playSfxFromFolders(['kendaraan/benturan'], { gain: 0.78 * s, rateMin: 0.92, rateMax: 1.08, echoMix: 0.14 })) {
      return;
    }
    this.triggerNoiseBurst('bandpass', 1100 + s * 600, 260, 1.0, 0.14, 0.38 * vol, 0.14, 24);
  }

  public playGateDing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (this.playSfxFromFolders(['dunia/gerbang'], { gain: 0.76, rateMin: 0.96, rateMax: 1.04, echoMix: 0.16 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const notes = [587.33, 880]; // D5 -> A5 bright punchy chime
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.08);
      gain.gain.setValueAtTime(0.24 * this.sfxVol * this.getChimeDuckFactor(), now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.4);
      osc.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.24);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.42);
    });
  }

  public playPop(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(380, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.07);
    gain.gain.setValueAtTime(0.24 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    osc.connect(gain);
    gain.connect(bus);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  public playBoing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(380, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
    gain.gain.setValueAtTime(0.28 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(bus);
    this.sendEcho(gain, 0.2);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playTrampolineBoing(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (this.playSfxFromFolders(['dunia/trampolin'], { gain: 0.85, rateMin: 0.95, rateMax: 1.08, echoMix: 0.18 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.28);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.42);
    gain.gain.setValueAtTime(0.38 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
    osc.connect(gain);
    gain.connect(bus);
    this.sendEcho(gain, 0.24);
    osc.start(now);
    osc.stop(now + 0.48);
    this.triggerSubKick(120, 48, 0.18, 0.42 * this.sfxVol * this.getDuckFactor(), 12);
  }

  public playDominoClack(chainStep = 0): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const semitoneRate = Math.min(1.5, Math.pow(2, Math.min(12, Math.max(0, chainStep)) / 24));
    if (this.playSfxFromFolders(['dunia/domino'], { gain: 0.72, rateMin: semitoneRate * 0.97, rateMax: semitoneRate * 1.03, echoMix: 0.12 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    // Playful ascending wooden marimba-like clack along domino chains
    const semitones = Math.min(18, Math.max(0, chainStep));
    const baseFreq = 320 * Math.pow(2, semitones / 12);
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(baseFreq * 1.45, now);
    osc.frequency.exponentialRampToValueAtTime(baseFreq, now + 0.06);
    gain.gain.setValueAtTime(0.3 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(bus);
    this.sendEcho(gain, 0.18);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSwingGateWhoosh(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (this.playSfxFromFolders(['dunia/gerbang'], { gain: 0.65, rateMin: 0.9, rateMax: 1.08, echoMix: 0.14 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(460, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(220, now + 0.28);
    gain.gain.setValueAtTime(0.12 * this.sfxVol * this.getDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  public playFoamWashBubbles(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [523, 659, 784, 1046];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + i * 0.07;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq * 0.8, t);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.15, t + 0.09);
      gain.gain.setValueAtTime(0.11 * this.sfxVol * this.getDuckFactor(), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  private lastCrashAt = 0;
  private lastScreamAt = 0;
  private lastLetterVoiceAt = 0;

  public playCrash(strength = 0.7): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('world_sfx')) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (!shouldTriggerCooldown(this.lastCrashAt, now, 0.14)) return;
    this.lastCrashAt = now;
    const s = Math.max(0.25, Math.min(1, strength));
    const vol = s * this.sfxVol * this.getDuckFactor();
    // Heavy chassis sub slam
    this.triggerSubKick(125, 24, 0.34, 0.72 * vol, 44);
    const isHeavyVehicle = this.currentClass === 'truck' || this.currentClass === 'tractor';
    const crashFolders = isHeavyVehicle
      ? ['kendaraan/tabrakan_truk', 'kendaraan/tabrakan_mobil']
      : ['kendaraan/tabrakan_mobil'];
    const playedFolderCrash = this.playSfxFromFolders(crashFolders, {
      gain: Math.min(1.0, 0.88 * s + 0.12),
      rateMin: 0.92,
      rateMax: 1.06,
      echoMix: 0.18,
    });
    if (!playedFolderCrash) {
      // Metallic crunch burst
      this.triggerNoiseBurst('bandpass', 980 + s * 650, 210, 0.9, 0.28, 0.56 * vol, 0.22, 36);
      // Crisp glass/panel snap transient
      this.triggerNoiseBurst('highpass', 2600, 900, 0.8, 0.1, 0.3 * vol, 0.12, 0);
    }
    // Auto-trigger real Gemini AI human reaction on heavy crashes (recorded into Shorts!)
    if (s >= 0.55 && shouldTriggerCooldown(this.lastAutoCrashReactAt, now, 2.1)) {
      this.lastAutoCrashReactAt = now;
      this.playVocalReaction(Math.random() < 0.55 ? 'yelp' : 'groan', { distanceScale: Math.min(1, s + 0.12) });
    }
  }

  /**
   * Plays REAL Gemini AI human vocal WAV clips (`public/sfx/*.wav`) via Web Audio
   * so screams, groans, rage roars, yelps & cheers sound authentic and ALWAYS enter Shorts/YT recordings!
   * Falls back cleanly to formant synthesis only if a category (e.g. animal) isn't in the WAV pack.
   */
  public playVocalReaction(
    kind: VocalReactionKind | 'blast',
    opts?: { priority?: boolean; distanceScale?: number; seed?: number },
  ): void {
    const targetCh: AudioChannel = kind === 'animal' ? 'edu_quiz' : 'vocal_reaction';
    if (!this.isChannelAllowed(targetCh)) return;
    if (kind !== 'animal' && (this.vocalReactionsSuppressed || this.eduCleanAudioMode)) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
    if (distScale <= 0.08) return;
    const basePreset = VOCAL_FORMANT_PRESETS[kind === 'blast' ? 'rage' : kind];
    const lastAt = this.lastVocalAtByKind[kind] ?? -99;
    const minGap = opts?.priority ? basePreset.cooldownSec * 1.1 : basePreset.cooldownSec * 1.8;
    if (!shouldTriggerCooldown(lastAt, now, minGap)) return;
    if (!opts?.priority && this.activeVocalVoices >= 2) return;

    // Prefer genuine folder-based audio clips from public/sfx/aksi/<folder>/
    const reactionFolders =
      kind === 'blast'
        ? ['aksi/reaksi_ledakan', 'aksi/teriakan']
        : kind === 'animal'
          ? []
          : [kind];
    if (
      reactionFolders.length > 0 &&
      this.playSfxFromFolders(reactionFolders, {
        gain: (kind === 'blast' || kind === 'rage' ? 0.92 : 0.86) * distScale,
        rateMin: kind === 'rage' ? 0.9 : 0.95,
        rateMax: kind === 'scream' || kind === 'yelp' ? 1.09 : 1.05,
        echoMix: kind === 'blast' || kind === 'scream' ? 0.24 : 0.16,
        isVocal: true,
      })
    ) {
      this.lastVocalAtByKind[kind] = now;
      this.lastScreamAt = now;
      return;
    }

    if (kind === 'blast') {
      return;
    }

    this.lastVocalAtByKind[kind] = now;
    this.lastScreamAt = now;
    this.activeVocalVoices += 1;

    const seed = opts?.seed ?? (this.vocalSeq += 1);
    const v = pickVocalVariant(kind, seed);
    const bus = this.getChannelBus(kind === 'animal' ? 'edu_quiz' : 'vocal_reaction');
    const voiceAtten = 1 / Math.sqrt(this.activeVocalVoices);
    const vol = v.outputGain * this.sfxVol * this.getDuckFactor() * distScale * voiceAtten;
    const dur = v.durationSec;
    const midAt = now + dur * v.f0MidAt;
    const stopAt = now + dur + 0.04;

    // Glottal pulse train (sawtooth) + chest sub-harmonic + vibrato panic modulation
    const glottal = this.ctx.createOscillator();
    glottal.type = kind === 'groan' ? 'sawtooth' : kind === 'animal' ? 'square' : 'sawtooth';
    glottal.frequency.setValueAtTime(v.f0Start, now);
    glottal.frequency.exponentialRampToValueAtTime(Math.max(40, v.f0Mid), midAt);
    glottal.frequency.exponentialRampToValueAtTime(Math.max(35, v.f0End), now + dur);

    const sub = this.ctx.createOscillator();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(Math.max(30, v.f0Start * 0.5), now);
    sub.frequency.exponentialRampToValueAtTime(Math.max(24, v.f0Mid * 0.5), midAt);
    sub.frequency.exponentialRampToValueAtTime(Math.max(20, v.f0End * 0.5), now + dur);
    const subGain = this.ctx.createGain();
    subGain.gain.value = v.subMix;

    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = v.vibratoHz;
    const lfoGain = this.ctx.createGain();
    lfoGain.gain.value = v.vibratoDepthHz;
    lfo.connect(lfoGain);
    lfoGain.connect(glottal.frequency);
    lfoGain.connect(sub.frequency);

    // Source mixer: glottal + vocal fry sub + breathy air noise
    const sourceBus = this.ctx.createGain();
    sourceBus.gain.value = 1.0;
    glottal.connect(sourceBus);
    sub.connect(subGain);
    subGain.connect(sourceBus);

    const noiseBuf = this.getNoiseBuffer();
    let breathSrc: AudioBufferSourceNode | null = null;
    if (noiseBuf && v.breathMix > 0.02) {
      breathSrc = this.ctx.createBufferSource();
      breathSrc.buffer = noiseBuf;
      const bFilter = this.ctx.createBiquadFilter();
      bFilter.type = 'bandpass';
      bFilter.frequency.setValueAtTime(v.breathCenterHz * v.formantScale, now);
      bFilter.Q.value = 1.2;
      const bGain = this.ctx.createGain();
      bGain.gain.value = v.breathMix;
      breathSrc.connect(bFilter);
      bFilter.connect(bGain);
      bGain.connect(sourceBus);
      const offset = Math.random() * Math.max(0, noiseBuf.duration - dur - 0.05);
      breathSrc.start(now, offset, dur + 0.04);
    }

    // Soft saturation for gritty, dramatic, modern cartoon vocal presence
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.getDriveCurve(v.driveAmount);
    shaper.oversample = '2x';
    sourceBus.connect(shaper);

    // 3 parallel sweeping vocal-tract formant filters (F1/F2/F3)
    const outEnv = this.ctx.createGain();
    outEnv.gain.setValueAtTime(0.001, now);
    outEnv.gain.linearRampToValueAtTime(vol, now + Math.min(0.035, dur * 0.08));
    outEnv.gain.setValueAtTime(vol * 0.92, now + dur * 0.55);
    outEnv.gain.exponentialRampToValueAtTime(0.001, now + dur);

    for (const f of v.formants) {
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(Math.max(120, f.startHz), now);
      bp.frequency.exponentialRampToValueAtTime(Math.max(120, f.midHz), midAt);
      bp.frequency.exponentialRampToValueAtTime(Math.max(120, f.endHz), now + dur);
      bp.Q.value = f.q;
      const fg = this.ctx.createGain();
      fg.gain.value = f.gain * 0.85;
      shaper.connect(bp);
      bp.connect(fg);
      fg.connect(outEnv);
    }

    outEnv.connect(bus);
    const echoSend = this.sendEcho(outEnv, v.echoMix);

    let releasedSynthVocal = false;
    const releaseSynthVocal = () => {
      if (releasedSynthVocal) return;
      releasedSynthVocal = true;
      this.activeVocalVoices = Math.max(0, this.activeVocalVoices - 1);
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

  public playCartoonScream(kind: 'human' | 'animal'): void {
    this.playVocalReaction(kind === 'animal' ? 'animal' : 'scream', { priority: true });
  }

  private playEduChime(freq: number, gainScale = 1): void {
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const vol = 0.34 * gainScale * this.sfxVol * this.getChimeDuckFactor();

    // Rich 3-layer marimba/bell chime (cuts clearly through music & records huge in Shorts!)
    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const sparkle = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const overGain = this.ctx.createGain();
    const sparkGain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, now);
    overGain.gain.value = 0.55;
    sparkle.type = 'sine';
    sparkle.frequency.setValueAtTime(freq * 3, now);
    sparkGain.gain.value = 0.25;

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(gain);
    overtone.connect(overGain);
    overGain.connect(gain);
    sparkle.connect(sparkGain);
    sparkGain.connect(gain);
    gain.connect(bus);
    this.sendEcho(gain, 0.28);

    osc.start(now);
    overtone.start(now);
    sparkle.start(now);
    osc.stop(now + 0.52);
    overtone.stop(now + 0.52);
    sparkle.stop(now + 0.52);

    // Subtle warm punch underneath every letter/number/shape hit
    this.triggerSubKick(Math.min(260, freq * 0.55), Math.max(70, freq * 0.22), 0.14, 0.24 * this.sfxVol * this.getChimeDuckFactor(), 0);
  }

  private ttsSuppressed = false;
  private vocalReactionsSuppressed = false;
  private eduCleanAudioMode = false;
  private safeRecordNoTts = false;
  private ttsSpeakSeq = 0;
  private lastQuizPraiseAt = 0;
  private activeEduVoiceNodes = new Set<AudioBufferSourceNode>();

  /** Stops any currently playing/queued educational voice clip and cancels active TTS. */
  public stopEduVoice(): void {
    this.cancelActiveTts();
    for (const node of Array.from(this.activeEduVoiceNodes)) {
      this.activeEduVoiceNodes.delete(node);
      try {
        node.stop();
        node.disconnect();
      } catch {
        // already stopped
      }
    }
  }

  /** Mute scream/yelp/rage/groan/cheer vocal reactions so educational voice stays clean. */
  public setVocalReactionsSuppressed(suppressed: boolean): void {
    this.vocalReactionsSuppressed = suppressed;
  }

  /**
   * Clean educational audio mode: strictly silences ALL war/battle/weapon/explosion/crash/impact/
   * fire/siren SFX and human screams so viewers stay focused on spoken letters, words, shapes, colors & chimes.
   */
  public setEduCleanAudioMode(enabled: boolean): void {
    this.eduCleanAudioMode = enabled;
  }

  /** Suppress all TTS announcements (e.g. during Mode Tempur) while keeping weapon & explosion SFX active. */
  public setTtsSuppressed(suppressed: boolean): void {
    this.ttsSuppressed = suppressed;
    if (suppressed) {
      this.cancelActiveTts();
    }
  }

  /** Mode Rekam Aman (No-TTS): disables unrecorded browser speechSynthesis fallback & empty ducking pauses. */
  public setSafeRecordNoTts(enabled: boolean): void {
    this.safeRecordNoTts = enabled;
    if (enabled) {
      this.cancelActiveTts();
    }
  }

  private cancelActiveTts(): void {
    this.ttsSpeakSeq += 1;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore speech synthesis cancellation errors
      }
    }
    this.speechDuckUntil = 0;
    this.applyMusicDuckVolume();
  }

  private canUseTts(mode: EduVoiceMode = 'clip'): boolean {
    return shouldAllowTtsFallback({
      mode,
      ttsSuppressed: this.ttsSuppressed,
      safeRecordNoTts: this.safeRecordNoTts,
    });
  }

  /**
   * Single entry point for static/hybrid educational cues:
   * tries public/sfx/edu/ folders first (100% captured in Shorts/YT recordings),
   * and falls back to browser TTS only when allowed by current mode.
   */
  public playEduCue(
    folders: readonly string[],
    opts: {
      fallbackText?: string;
      lang?: GlobalLangCode;
      mode?: EduVoiceMode;
      gain?: number;
      echoMix?: number;
    } = {},
  ): boolean {
    if (this.muted) return false;
    if (
      this.playSfxFromFolders(folders, {
        gain: opts.gain ?? 0.96,
        rateMin: 0.98,
        rateMax: 1.02,
        echoMix: opts.echoMix ?? 0.08,
        isEduVoice: true,
      })
    ) {
      this.scheduleSpeechDuck(1100);
      return true;
    }
    if (opts.fallbackText && this.canUseTts(opts.mode ?? 'clip')) {
      const lang = opts.lang ?? 'en';
      if (lang === 'en' || lang === 'id') {
        this.speakEdu(opts.fallbackText, lang);
      } else {
        this.playGlobalSpeech(opts.fallbackText, lang);
      }
      return true;
    }
    return false;
  }

  /**
   * Sample-accurate Web Audio stitching for modular educational phrases
   * (e.g. [blue.wav] + [dump_truck.wav] or [find_letter.wav] + [A.wav]).
   * Falls back cleanly to TTS only if any clip is missing AND TTS is allowed.
   */
  public playEduSequence(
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
    if (this.muted || steps.length === 0) return false;
    if (this.ensureContextReady() && this.ctx && this.masterGain) {
      const resolved: AudioBuffer[] = [];
      let allFound = true;
      for (const step of steps) {
        const buf = this.resolveSfxBuffer(step.folders);
        if (!buf) {
          allFound = false;
          break;
        }
        resolved.push(buf);
      }
      if (allFound && resolved.length === steps.length) {
        const gapSec = Math.max(0.02, Math.min(0.45, (opts.gapMs ?? 95) / 1000));
        let cursor = this.ctx.currentTime + 0.015;
        let totalSec = 0;
        for (let i = 0; i < resolved.length; i++) {
          const dur = this.scheduleBufferAt(resolved[i], cursor, {
            gain: opts.gain ?? 0.96,
            echoMix: opts.echoMix ?? 0.08,
          });
          cursor += dur + (i < resolved.length - 1 ? gapSec : 0);
          totalSec += dur + (i < resolved.length - 1 ? gapSec : 0);
        }
        this.scheduleSpeechDuck(Math.max(900, Math.round(totalSec * 1000) + 180));
        return true;
      }
    }
    if (opts.fallbackText && this.canUseTts(opts.mode ?? 'clip')) {
      const lang = opts.lang ?? 'en';
      if (lang === 'en' || lang === 'id') {
        this.speakEdu(opts.fallbackText, lang);
      } else {
        this.playGlobalSpeech(opts.fallbackText, lang);
      }
      return true;
    }
    return false;
  }

  private speakEdu(
    text: string,
    lang: 'en' | 'id' = 'en',
    mode: EduVoiceMode = 'clip',
    opts?: { rate?: number; pitch?: number; minDuckMs?: number; allowEvenIfNoTts?: boolean },
  ): void {
    if (this.ttsSuppressed) return;
    if (!opts?.allowEvenIfNoTts && !this.canUseTts(mode)) return;
    // Duck music & engine firmly while educational speech plays so English/ID pronunciation stays crystal clear
    const estMs = Math.max(opts?.minDuckMs ?? 1350, Math.min(3800, 1000 + text.length * 110));
    this.scheduleSpeechDuck(estMs);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const seq = ++this.ttsSpeakSeq;
    const dispatchSpeak = () => {
      if (this.muted || this.ttsSuppressed || seq !== this.ttsSpeakSeq) return;
      try {
        const synth = window.speechSynthesis;
        if (synth.paused) {
          synth.resume();
        }
        const utter = new SpeechSynthesisUtterance(text);
        const voices = synth.getVoices();
        const preferNatural = (pool: SpeechSynthesisVoice[]) =>
          pool.find((v) => /google|natural|neural|samantha|microsoft/i.test(v.name)) ?? pool[0];
        if (lang === 'id') {
          const idVoices = voices.filter((v) => /^id\b/i.test(v.lang));
          const idVoice = preferNatural(idVoices);
          if (idVoice) {
            utter.voice = idVoice;
            utter.lang = idVoice.lang;
          } else {
            utter.lang = 'id-ID';
          }
        } else {
          const enUsVoices = voices.filter((v) => /^en-US\b/i.test(v.lang));
          const enVoices = enUsVoices.length > 0 ? enUsVoices : voices.filter((v) => /^en\b/i.test(v.lang));
          const enVoice = preferNatural(enVoices);
          if (enVoice) {
            utter.voice = enVoice;
            utter.lang = enVoice.lang;
          } else {
            utter.lang = 'en-US';
          }
        }
        utter.volume = Math.max(0, Math.min(1, this.masterVol * Math.max(0.85, this.sfxVol)));
        utter.rate = opts?.rate ?? (text.length > 1 ? 0.85 : 0.78);
        utter.pitch = opts?.pitch ?? 1.04;
        utter.onend = () => {
          if (seq === this.ttsSpeakSeq) {
            this.speechDuckUntil = 0;
            this.applyMusicDuckVolume();
          }
        };
        utter.onerror = () => {
          if (seq === this.ttsSpeakSeq) {
            this.speechDuckUntil = 0;
            this.applyMusicDuckVolume();
          }
        };
        synth.speak(utter);
      } catch {
        // Ignore TTS failure in headless/restricted browsers; chime already played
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

  /**
   * Speaks the exact hit alphabet letter (A–Z) via TTS (EN or ID) with clear, unhurried
   * articulation instead of clipped short MP3 letter samples, over a gentle chime accent.
   */
  public playLetterVoice(rawLetter: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 300) return;
    this.lastLetterVoiceAt = nowMs;

    this.ensureContextReady();
    const spokenLetter = formatLetterTtsText(rawLetter);
    this.playEduChime(getLetterNoteFreq(spokenLetter), 0.45);
    this.speakEdu(spokenLetter, lang, 'tts-only', {
      rate: 0.78,
      pitch: 1.04,
      minDuckMs: 1350,
      allowEvenIfNoTts: true,
    });
  }

  /**
   * Plays a gentle rising fanfare chime and clearly speaks the complete spelled word via TTS
   * (e.g. "Arka", "Budi") without overlapping shout/praise clips.
   */
  public playWordVoice(word: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const spokenWord = formatWordTtsText(word);
    if (!spokenWord) return;
    const ready = this.ensureContextReady();
    if (ready && this.ctx && this.masterGain) {
      const bus = this.sfxGainNode ?? this.masterGain;
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, idx) => {
        if (!this.ctx || !this.masterGain) return;
        const t = this.ctx.currentTime + idx * 0.08;
        const osc = this.ctx.createOscillator();
        const over = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(f, t);
        over.type = 'sine';
        over.frequency.setValueAtTime(f * 2, t);
        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.16 * this.sfxVol * this.getChimeDuckFactor(), t + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
        osc.connect(gain);
        over.connect(gain);
        gain.connect(bus);
        this.sendEcho(gain, 0.22);
        osc.start(t);
        over.start(t);
        osc.stop(t + 0.5);
        over.stop(t + 0.5);
      });
      if (typeof window !== 'undefined') {
        window.setTimeout(() => {
          this.speakEdu(spokenWord, lang, 'tts-only', {
            rate: 0.84,
            pitch: 1.04,
            minDuckMs: 1800,
            allowEvenIfNoTts: true,
          });
        }, 120);
      } else {
        this.speakEdu(spokenWord, lang, 'tts-only', {
          rate: 0.84,
          pitch: 1.04,
          minDuckMs: 1800,
          allowEvenIfNoTts: true,
        });
      }
      return;
    }
    this.speakEdu(spokenWord, lang, 'tts-only', {
      rate: 0.84,
      pitch: 1.04,
      minDuckMs: 1800,
      allowEvenIfNoTts: true,
    });
  }

  /**
   * Speaks the geometric shape name ("Triangle"/"Segitiga", "Sphere"/"Bola", etc.)
   * using public/sfx/edu/bentuk_{lang}/{id} first, falling back to TTS if allowed.
   */
  public playShapeVoice(rawShape: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 260) return;
    this.lastLetterVoiceAt = nowMs;

    const shapeDef = getShapeDef(rawShape);
    const label = lang === 'id' ? shapeDef.labelId : shapeDef.labelEn;
    const shapeId = normalizeShapeKind(rawShape);
    this.playEduChime(getShapeNoteFreq(rawShape));
    this.playEduCue([buildShapeSfxKey(shapeId, lang), buildShapeSfxKey(shapeId, 'en')], {
      fallbackText: label,
      lang,
      mode: 'clip',
    });
  }

  /** Speaks numbers 1–20 using public/sfx/edu/angka_{lang}/{n} first, then TTS for global langs or missing files. */
  public playNumberVoice(rawNum: string | number, lang: GlobalLangCode = 'en', opts?: { skipChime?: boolean }): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 260) return;
    this.lastLetterVoiceAt = nowMs;

    const n = normalizeNumberValue(rawNum);
    if (!opts?.skipChime) {
      this.playEduChime(getNumberNoteFreq(n));
    }
    const clipLang = toClipLang(lang);
    const fallbackWord =
      lang === 'id'
        ? getNumberWordId(n)
        : lang === 'en'
          ? getNumberWordEn(n)
          : (GLOBAL_LANGUAGES[lang]?.numberWords[n - 1] ?? getNumberWordEn(n));
    this.playEduCue(
      lang === 'en' || lang === 'id' ? [buildNumberSfxKey(n, clipLang)] : [],
      { fallbackText: fallbackWord, lang, mode: 'clip' },
    );
  }

  /** Plays educational animal chime + folder clip (if present) or Web Audio shriek (100% recorded in Shorts). */
  public playAnimalVoice(assetId: string, lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const info = getAnimalEduInfo(assetId);
    if (!info) {
      if (this.playSfxFromFolders([buildAnimalSfxKey(assetId)], { gain: 0.94, echoMix: 0.14 })) {
        return;
      }
      this.playVocalReaction('animal', { priority: true });
      return;
    }
    this.playEduChime(info.pitchHz * 1.5);
    if (
      this.playSfxFromFolders([buildAnimalSfxKey(info.assetId)], {
        gain: 0.95,
        rateMin: 0.96,
        rateMax: 1.04,
        echoMix: 0.12,
      })
    ) {
      return;
    }
    this.playVocalReaction('animal', { priority: true, distanceScale: 0.78 });
    this.speakEdu(lang === 'id' ? info.voiceLineId : info.voiceLineEn, lang, 'clip');
  }

  /** Speaks any short educational phrase (e.g. "Blue Dump Truck!", "Where is the Star?"). */
  public playPhraseVoice(text: string, lang: 'en' | 'id' = 'en', mode: EduVoiceMode = 'clip'): void {
    if (this.muted || !text.trim()) return;
    this.speakEdu(text, lang, mode);
  }

  /** Stitched Color Tunnel & Live Focus Card announcement: [color] + [vehicle] (EN) / [vehicle] + [color] (ID). */
  public playColoredVehicleVoice(
    assetId: string,
    colorHex: string,
    fallbackPhrase: string,
    lang: GlobalLangCode = 'en',
  ): void {
    if (this.muted) return;
    const steps = buildColoredVehicleSequence(assetId, colorHex, lang);
    this.playEduSequence(steps, {
      gapMs: 85,
      fallbackText: fallbackPhrase,
      lang,
      mode: 'clip',
    });
  }

  /** Stitched Color Sorting Garage announcement: [color] + ["goes to the garage!" / "masuk ke garasi!"]. */
  public playGarageSortVoice(
    colorHexOrKey: string,
    matched: boolean,
    fallbackPhrase: string,
    lang: GlobalLangCode = 'en',
  ): void {
    if (this.muted) return;
    const steps = buildGarageSortSequence(colorHexOrKey, matched, lang);
    this.playEduSequence(steps, {
      gapMs: 95,
      fallbackText: fallbackPhrase,
      lang,
      mode: 'clip',
    });
  }

  /** Stitched "Find It!" quiz prompt: [prompt phrase] + [existing letter/number/shape/animal clip]. */
  public playQuizPromptVoice(
    kind: 'letter' | 'number' | 'shape' | 'animal',
    targetLabelOrAssetId: string,
    fallbackPrompt: string,
    lang: 'en' | 'id' = 'en',
  ): void {
    if (this.muted) return;
    this.stopEduVoice();
    const steps = buildQuizPromptSequence(kind, targetLabelOrAssetId, lang);
    this.playEduSequence(steps, {
      gapMs: 100,
      fallbackText: fallbackPrompt,
      lang,
      mode: 'clip',
    });
  }

  /** Plays quiz praise clip from edu/pujian_{lang} or falls back to TTS when allowed. */
  public playQuizPraiseVoice(lang: 'en' | 'id' = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastQuizPraiseAt < 900) return;
    this.lastQuizPraiseAt = nowMs;
    this.stopEduVoice();
    this.playEduCue([`edu/pujian_${lang}`, 'edu/pujian_en'], {
      fallbackText: lang === 'id' ? 'Hebat! Benar!' : 'Great job!',
      lang,
      mode: 'clip',
    });
  }

  /** Plays Rescue Mode 3-act narration clip or falls back to TTS when allowed. */
  public playRescueActVoice(
    actIndex: number,
    fallbackLine: string,
    lang: GlobalLangCode = 'en',
  ): void {
    if (this.muted) return;
    const folders = lang === 'en' || lang === 'id' ? buildRescueActFolders(actIndex, lang) : [];
    this.playEduCue(folders, {
      fallbackText: fallbackLine,
      lang,
      mode: 'clip',
    });
  }

  /** Plays YouTube Shorts CTA clip from edu/cta_short_{lang} or falls back to TTS when allowed. */
  public playCtaVoice(fallbackLine: string, lang: GlobalLangCode = 'en'): void {
    if (this.muted) return;
    const folders = lang === 'en' || lang === 'id' ? [`edu/cta_short_${lang}`, 'edu/cta_short_en'] : [];
    this.playEduCue(folders, {
      fallbackText: fallbackLine,
      lang,
      mode: 'clip',
    });
  }

  /**
   * Hybrid Birthday greeting: plays generic recorded clip (`edu/ultah_generik_{lang}`)
   * if available, and keeps TTS exception for personalized custom names when allowed.
   */
  public playBirthdayVoice(bannerText: string, lang: GlobalLangCode = 'en'): void {
    if (this.muted) return;
    const folders = lang === 'en' || lang === 'id' ? buildBirthdayGenericFolders(lang) : [];
    const playedGeneric = this.playSfxFromFolders(folders, {
      gain: 0.94,
      rateMin: 0.98,
      rateMax: 1.02,
      echoMix: 0.12,
    });
    if (playedGeneric) {
      this.scheduleSpeechDuck(1600);
      return;
    }
    this.playGlobalSpeech(bannerText, lang, 'hybrid');
  }

  /** Sparkly rising arpeggio for Color Tunnel / Car Wash repaint events. */
  public playTunnelWashChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (this.playSfxFromFolders(['dunia/cuci_mobil'], { gain: 0.86, rateMin: 0.96, rateMax: 1.04, echoMix: 0.2 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const freqs = [523.25, 659.25, 783.99, 987.77, 1318.5];
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.055);
      gain.gain.setValueAtTime(0.001, now + i * 0.055);
      gain.gain.linearRampToValueAtTime(0.24 * this.sfxVol * this.getChimeDuckFactor(), now + i * 0.055 + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.055 + 0.42);
      osc.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.28);
      osc.start(now + i * 0.055);
      osc.stop(now + i * 0.055 + 0.44);
    });
  }

  /** Soft pressurized paint spray whoosh + bubbly hiss when driving inside a Paint Tunnel. */
  public playPaintSpraySound(intensity = 1): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const dur = 0.28;
    const sampleCount = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buf = this.ctx.createBuffer(1, sampleCount, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < sampleCount; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / sampleCount * 0.35);
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1600, now);
    filter.frequency.exponentialRampToValueAtTime(2800, now + dur);
    filter.Q.value = 1.4;
    const gain = this.ctx.createGain();
    const vol = Math.min(0.32, 0.14 * intensity) * this.sfxVol * this.getChimeDuckFactor();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(bus);
    src.start(now);
    src.stop(now + dur + 0.02);
  }

  /** Speaks the painted color after exiting a Paint Spray Tunnel (uses recorded clips for 8 core colors, or Web Speech TTS for custom colors/phrases). */
  public playPaintColorVoice(
    spec: { id: string; hex: string; nameEn: string; nameId: string },
    opts: {
      lang: 'en' | 'id' | 'both';
      phraseStyle: 'color' | 'color_vehicle';
      assetId?: string;
      fallbackPhrase: string;
      preferTts?: boolean;
    },
  ): void {
    if (this.muted) return;
    this.stopEduVoice();
    this.playTunnelWashChime();

    const coreColors = new Set(['red', 'blue', 'green', 'yellow', 'pink', 'purple', 'orange', 'cyan']);
    const colorKey = spec.id.toLowerCase();
    const isRecorded = coreColors.has(colorKey) && !opts.preferTts;

    if (opts.phraseStyle === 'color_vehicle' && opts.assetId && opts.lang !== 'both' && !opts.preferTts) {
      this.playColoredVehicleVoice(opts.assetId, spec.hex, opts.fallbackPhrase, opts.lang);
      return;
    }

    if (opts.lang === 'both') {
      if (isRecorded && opts.phraseStyle === 'color') {
        this.playEduSequence(
          [
            { folders: [`edu/warna_en/${colorKey}`] },
            { folders: [`edu/warna_id/${colorKey}`] },
          ],
          {
            gapMs: 260,
            fallbackText: opts.fallbackPhrase,
            lang: 'en',
            mode: 'tts-only',
          },
        );
        return;
      }
      this.speakEdu(opts.fallbackPhrase, 'en', 'tts-only', {
        rate: 0.88,
        pitch: 1.05,
        minDuckMs: 1800,
        allowEvenIfNoTts: true,
      });
      return;
    }

    const activeLang = opts.lang;
    const spokenText = opts.phraseStyle === 'color'
      ? (activeLang === 'id' ? spec.nameId : spec.nameEn)
      : opts.fallbackPhrase;

    if (isRecorded && opts.phraseStyle === 'color') {
      this.playEduCue([`edu/warna_${activeLang}/${colorKey}`], {
        fallbackText: spokenText,
        lang: activeLang,
        mode: 'tts-only',
      });
      return;
    }

    this.speakEdu(spokenText, activeLang, 'tts-only', {
      rate: 0.88,
      pitch: 1.06,
      minDuckMs: 1450,
      allowEvenIfNoTts: true,
    });
  }

  /** Cheerful celebratory fanfare when viewer/driver finds the Quiz target. */
  public playQuizSuccessFanfare(opts?: { skipPraise?: boolean }): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const freqs = [587.33, 739.99, 880, 1174.66];
    const peakGain = opts?.skipPraise ? 0.16 : 0.28;
    freqs.forEach((f, i) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const over = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + i * 0.07);
      over.type = 'sine';
      over.frequency.setValueAtTime(f * 2, now + i * 0.07);
      gain.gain.setValueAtTime(peakGain * this.sfxVol * this.getChimeDuckFactor(), now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.5);
      osc.connect(gain);
      over.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.3);
      osc.start(now + i * 0.07);
      over.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.52);
      over.stop(now + i * 0.07 + 0.52);
    });
    if (opts?.skipPraise) return;
    if (!this.playSfxFromFolders(['edu/pujian_id', 'edu/pujian_en'], { gain: 0.9, echoMix: 0.14, isEduVoice: true })) {
      this.playVocalReaction('cheer', { priority: true, distanceScale: 0.78 });
    }
  }

  /** Crisp kids-friendly countdown tick (3, 2, 1) for Auto Edu quiz modes. */
  public playCountdownTick(value: 1 | 2 | 3): void {
    if (this.muted || !this.isChannelAllowed('edu_quiz') || !this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus('edu_quiz');
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseHz = value === 1 ? 880 : value === 2 ? 660 : 523.25;
    osc.frequency.setValueAtTime(baseHz, now);
    osc.frequency.exponentialRampToValueAtTime(baseHz * (value === 1 ? 1.18 : 1.04), now + 0.12);
    g.gain.setValueAtTime(0.001, now);
    g.gain.linearRampToValueAtTime(0.22 * this.sfxVol * this.getChimeDuckFactor(), now + 0.012);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(g);
    g.connect(bus);
    this.sendEcho(g, 0.18, 'edu_quiz');
    osc.start(now);
    osc.stop(now + 0.22);
  }

  /**
   * Plays an audio clip strictly from a migrated Entity Bundle slot (`src/entities/<bucket>/<id>/sfx/*`).
   * Never cross-falls back to another slot, entity, legacy folder, or synth oscillator.
   */
  private playEntitySlotAudio(
    assetId: string,
    slot: EntityAudioSlot,
    opts?: {
      gain?: number;
      rate?: number;
      echoMix?: number;
      isEduVoice?: boolean;
      channel?: AudioChannel;
    },
  ): boolean {
    const url = getEntityAudioUrl(assetId, slot);
    if (!url) return false;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return false;
    const ch: AudioChannel = opts?.channel ?? (opts?.isEduVoice ? 'edu_quiz' : 'world_sfx');
    if (!this.isChannelAllowed(ch)) return false;
    const buf = this.entityBuffers.get(url);
    if (!buf) return false;
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus(ch);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = opts?.rate ?? 1.0;
    const gain = this.ctx.createGain();
    const target = (opts?.gain ?? 1.0) * this.sfxVol * this.getDuckFactor();
    gain.gain.setValueAtTime(Math.max(0.05, Math.min(1.15, target)), now);
    src.connect(gain);
    gain.connect(bus);
    const echoSend = (opts?.echoMix ?? 0) > 0 ? this.sendEcho(gain, opts?.echoMix ?? 0, ch) : null;
    const trackEdu = Boolean(opts?.isEduVoice);
    if (trackEdu) {
      this.activeEduVoiceNodes.add(src);
    }
    let released = false;
    const release = () => {
      if (released) return;
      released = true;
      if (trackEdu) {
        this.activeEduVoiceNodes.delete(src);
      }
      try {
        src.disconnect();
        gain.disconnect();
        echoSend?.disconnect();
      } catch {
        // already disconnected
      }
    };
    src.onended = release;
    if (typeof window !== 'undefined') {
      const safeMs = Math.max(900, Math.round((buf.duration / Math.max(0.5, src.playbackRate.value)) * 1000) + 450);
      window.setTimeout(release, safeMs);
    }
    try {
      src.start(now);
      return true;
    } catch {
      release();
      return false;
    }
  }

  /**
   * Plays a bird, farm/pet animal, or wild animal call routed cleanly through `eduBus`.
   * Uses the migrated Entity Bundle audio when available, or legacy `public/sfx/hewan_sfx/<assetId>/`.
   */
  public playCreatureVoice(assetId: string): boolean {
    const profile = resolveCreatureSoundProfile(assetId);
    if (!profile) return false;
    if (this.muted || !this.isChannelAllowed('edu_quiz') || !this.ensureContextReady() || !this.ctx || !this.masterGain) {
      return false;
    }
    if (hasEntityBundle(assetId)) {
      if (
        this.playEntitySlotAudio(assetId, 'voice', {
          gain: 1.0,
          rate: 1.0,
          echoMix: 0,
          isEduVoice: true,
          channel: 'edu_quiz',
        })
      ) {
        return true;
      }
      if (this.sfxLoadPromise && getEntityAudioUrl(assetId, 'voice')) {
        void this.sfxLoadPromise.then(() => {
          if (!this.muted && this.isChannelAllowed('edu_quiz')) {
            this.playEntitySlotAudio(assetId, 'voice', {
              gain: 1.0,
              rate: 1.0,
              echoMix: 0,
              isEduVoice: true,
              channel: 'edu_quiz',
            });
          }
        });
        return true;
      }
      return false;
    }
    const folder = resolveRealSfxFolder(assetId);
    if (
      this.playSfxFromFolders([folder], {
        gain: 1.0,
        rateMin: 1.0,
        rateMax: 1.0,
        echoMix: 0,
        isEduVoice: true,
        channel: 'edu_quiz',
      })
    ) {
      return true;
    }
    if (this.sfxLoadPromise) {
      void this.sfxLoadPromise.then(() => {
        if (!this.muted && this.isChannelAllowed('edu_quiz')) {
          this.playSfxFromFolders([folder], {
            gain: 1.0,
            rateMin: 1.0,
            rateMax: 1.0,
            echoMix: 0,
            isEduVoice: true,
            channel: 'edu_quiz',
          });
        }
      });
      return true;
    }
    return false;
  }

  /**
   * Plays the authentic clue audio for Tebak Suara! inside the isolated `edu_quiz` channel.
   * Uses ONLY real recorded MP3 assets from canonical folders (`hewan_sfx/`, `kendaraan_sfx/`, `aksi/monster_titan/`)
   * at exact 1.0x pitch, loudness-normalized, with zero oscillator synthesis.
   */
  public playGuessSoundClue(assetId: string, _lang: 'en' | 'id' = 'id'): void {
    this.stopGuessSoundAudio();
    if (this.muted || !this.isChannelAllowed('edu_quiz') || !this.ensureContextReady() || !this.ctx || !this.masterGain) {
      return;
    }
    // Migrated Entity Bundle clue: strict isolated playback (ZERO cross-fallback!)
    if (hasEntityBundle(assetId)) {
      if (
        this.playEntitySlotAudio(assetId, 'clue', {
          gain: 1.0,
          rate: 1.0,
          echoMix: 0,
          isEduVoice: true,
          channel: 'edu_quiz',
        })
      ) {
        return;
      }
      if (this.sfxLoadPromise && getEntityAudioUrl(assetId, 'clue')) {
        void this.sfxLoadPromise.then(() => {
          if (!this.muted && this.isChannelAllowed('edu_quiz')) {
            this.playEntitySlotAudio(assetId, 'clue', {
              gain: 1.0,
              rate: 1.0,
              echoMix: 0,
              isEduVoice: true,
              channel: 'edu_quiz',
            });
          }
        });
      }
      return;
    }
    const folder = resolveRealSfxFolder(assetId);

    // 1. Primary path: REAL recorded MP3 asset from canonical SFX folder
    if (
      this.playSfxFromFolders([folder], {
        gain: 1.0,
        rateMin: 1.0,
        rateMax: 1.0,
        echoMix: 0,
        isEduVoice: true,
        channel: 'edu_quiz',
      })
    ) {
      return;
    }

    // Wait for initial manifest preload instead of falling back to harsh synth oscillators
    if (this.sfxLoadPromise) {
      void this.sfxLoadPromise.then(() => {
        if (!this.muted && this.isChannelAllowed('edu_quiz')) {
          this.playSfxFromFolders([folder], {
            gain: 1.0,
            rateMin: 1.0,
            rateMax: 1.0,
            echoMix: 0,
            isEduVoice: true,
            channel: 'edu_quiz',
          });
        }
      });
      return;
    }

    // 2. Character footsteps (only if a custom footstep actor without MP3 is requested manually)
    const stepProfile = resolveStepSoundProfile(assetId);
    if (stepProfile) {
      for (let i = 0; i < 4; i++) {
        this.scheduleScopedTimer(
          'edu_quiz',
          () => {
            this.tickMovementStep(assetId, 8, 10, performance.now() / 1000 + i * 0.01, 'edu_quiz');
          },
          i * Math.max(150, Math.min(340, Math.round(stepProfile.baseIntervalSec * 650))),
        );
      }
      return;
    }

    // 3. Emergency sirens — routed cleanly through `edu_quiz` bus so background sirens stay HARD-SILENCED!
    const vProfile = resolveVehicleMovementSound(assetId, 'sedan');
    if (vProfile.sirenKind) {
      this.playSirenPulse(vProfile.sirenKind, 1.0, 'edu_quiz');
      this.scheduleScopedTimer(
        'edu_quiz',
        () => {
          this.playSirenPulse(vProfile.sirenKind!, 0.96, 'edu_quiz');
        },
        720,
      );
      return;
    }

    // 4. Vehicle/tank/aircraft/boat engine preview routed through `edu_quiz` bus
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus('edu_quiz');
    const p = computeVehicleAudioParams(vProfile, 12, 18);
    const osc = this.ctx.createOscillator();
    const sub = this.ctx.createOscillator();
    const filt = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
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
    const peak = Math.min(0.28, 0.22 * vProfile.gainScale) * this.sfxVol * this.getChimeDuckFactor();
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
      const wOsc = this.ctx.createOscillator();
      const wG = this.ctx.createGain();
      wOsc.type = 'sine';
      wOsc.frequency.setValueAtTime(vProfile.whineFreqBase ?? 320, now);
      wOsc.frequency.exponentialRampToValueAtTime(p.whineFreq * 1.1, now + 0.65);
      wG.gain.setValueAtTime(0.001, now);
      wG.gain.linearRampToValueAtTime(Math.min(0.14, p.whineGain * 0.5) * this.sfxVol, now + 0.1);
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
        this.scheduleScopedTimer(
          'edu_quiz',
          () => {
            this.playVehiclePulse(vProfile.pulseKind, 0.85, assetId, 'edu_quiz');
          },
          i * stepMs,
        );
      }
    }
  }

  /** Plays the reveal fanfare plus recorded vehicle/animal name MP3 (or bird/animal sound encore) when a Tebak Suara gate opens. */
  public playGuessSoundReveal(assetId: string, lang: 'en' | 'id' = 'id'): void {
    this.clearChannelTimers('edu_quiz');
    if (this.muted || !this.isChannelAllowed('edu_quiz')) return;
    this.playQuizSuccessFanfare({ skipPraise: true });
    const creature = resolveCreatureSoundProfile(assetId);
    const clipFolder = creature?.hasVoiceClip
      ? buildAnimalSfxKey(assetId)
      : creature
        ? null
        : `edu/kendaraan_${lang}/${assetId}`;
    const praiseFolder = lang === 'en' ? 'edu/pujian_en' : 'edu/pujian_id';
    this.scheduleScopedTimer(
      'edu_quiz',
      () => {
        if (creature && !creature.hasVoiceClip) {
          this.playCreatureVoice(assetId);
          this.scheduleScopedTimer(
            'edu_quiz',
            () => {
              this.playSfxFromFolders([praiseFolder], { gain: 0.86, echoMix: 0.12, isEduVoice: true });
            },
            1650,
          );
          return;
        }
        if (
          !clipFolder ||
          !this.playSfxFromFolders([clipFolder], { gain: 0.95, echoMix: 0.08, isEduVoice: true })
        ) {
          this.playSfxFromFolders([praiseFolder], { gain: 0.9, echoMix: 0.12, isEduVoice: true });
          return;
        }
        this.scheduleScopedTimer(
          'edu_quiz',
          () => {
            this.playSfxFromFolders([praiseFolder], { gain: 0.86, echoMix: 0.12, isEduVoice: true });
          },
          900,
        );
      },
      260,
    );
  }

  /** Plays the recorded short CTA audio clip in ID or EN. */
  public playEduCta(lang: 'en' | 'id' = 'id'): void {
    if (this.muted || !this.isChannelAllowed('edu_quiz')) return;
    const folder = lang === 'en' ? 'edu/cta_short_en' : 'edu/cta_short_id';
    this.playSfxFromFolders([folder], { gain: 0.95, echoMix: 0.08, isEduVoice: true });
  }

  /** #29 Multi-language global TTS speech with music auto-ducking. */
  public playGlobalSpeech(
    text: string,
    langCode: GlobalLangCode = 'en',
    mode: EduVoiceMode = 'clip',
  ): void {
    if (this.muted || !this.canUseTts(mode) || !text.trim()) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      const synth = window.speechSynthesis;
      synth.cancel();
      this.scheduleSpeechDuck(2600);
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
      utter.volume = Math.max(0, Math.min(1, this.masterVol * Math.max(0.75, this.sfxVol) * 1.1));
      utter.rate = 0.94;
      utter.pitch = 1.08;
      utter.onend = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      utter.onerror = () => {
        this.speechDuckUntil = 0;
        this.applyMusicDuckVolume();
      };
      synth.speak(utter);
    } catch {
      // ignore restricted TTS environments
    }
  }

  /** #25 Phonics voice: "A is for Apple!" + tuned chime. */
  public playPhonicsVoice(rawLetter: string, langCode: GlobalLangCode = 'en'): void {
    if (this.muted) return;
    const nowMs = performance.now();
    if (nowMs - this.lastLetterVoiceAt < 300) return;
    this.lastLetterVoiceAt = nowMs;
    const info = getPhonicsInfo(rawLetter);
    this.playEduChime(getLetterNoteFreq(info.letter));
    if (
      this.playSfxFromFolders(
        [`edu/phonics_en/${info.letter}`, buildLetterSfxKey(info.letter, 'en')],
        { gain: 0.96, rateMin: 0.98, rateMax: 1.02, echoMix: 0.08 },
      )
    ) {
      return;
    }
    this.playGlobalSpeech(info.speechLine, langCode === 'id' ? 'en' : langCode);
  }

  /** #23 Color Sorting Garage celebration chime. */
  public playGarageSuccessChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + idx * 0.06);
      gain.gain.setValueAtTime(0.26 * this.sfxVol * this.getChimeDuckFactor(), now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.44);
      osc.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.28);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.46);
    });
    if (!this.playSfxFromFolders(['edu/pujian_id', 'edu/pujian_en'], { gain: 0.88, echoMix: 0.14 })) {
      this.playVocalReaction('cheer', { priority: true, distanceScale: 0.72 });
    }
  }

  /** #24 Ascending marimba pop chime for Counting Physics Drop (1 → 20). */
  public playCountPopChime(n: number): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const freq = getNumberNoteFreq(n);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq * 0.85, now);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.15, now + 0.08);
    gain.gain.setValueAtTime(0.28 * this.sfxVol * this.getChimeDuckFactor(), now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(bus);
    this.sendEcho(gain, 0.22);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  /** #33 Cheerful short "Happy Birthday" Web Audio melody or folder audio clip. */
  public playBirthdaySongChime(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (this.playSfxFromFolders(['edu/ultah_en', 'edu/ultah_id'], { gain: 0.9, rateMin: 0.99, rateMax: 1.01, echoMix: 0.14 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const melody: [number, number][] = [
      [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [349.23, 0.38], [329.63, 0.65],
      [261.63, 0.2], [261.63, 0.2], [293.66, 0.38], [261.63, 0.38], [392.0, 0.38], [349.23, 0.7],
    ];
    let offset = 0;
    for (const [freq, dur] of melody) {
      if (!this.ctx || !this.masterGain) break;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq * 2, now + offset);
      gain.gain.setValueAtTime(0.001, now + offset);
      gain.gain.linearRampToValueAtTime(0.24 * this.sfxVol * this.getChimeDuckFactor(), now + offset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + offset + dur * 0.92);
      osc.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.24);
      osc.start(now + offset);
      osc.stop(now + offset + dur);
      offset += dur;
    }
  }

  /** Synthesized booming sky firework burst & crackle (or folder audio clip) for Birthday Finale. */
  public playFireworkBurst(): void {
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    if (this.playSfxFromFolders(['dunia/kembang_api'], { gain: 0.9, rateMin: 0.94, rateMax: 1.06, echoMix: 0.26 })) {
      return;
    }
    const now = this.ctx.currentTime;
    const bus = this.sfxGainNode ?? this.masterGain;
    const vol = this.sfxVol * this.getDuckFactor();
    // Deep booming thump + crisp air crack
    this.triggerSubKick(165, 32, 0.46, 0.72 * vol, 36);
    this.triggerNoiseBurst('highpass', 1500, 420, 0.8, 0.24, 0.48 * vol, 0.34, 18);

    // Sparkling crackle chimes high in the sky
    const sparkleNotes = [1046.5, 1318.5, 1567.98, 1760, 2093];
    sparkleNotes.forEach((f, idx) => {
      if (!this.ctx || !this.masterGain) return;
      const t = now + 0.04 + idx * 0.055;
      const s = this.ctx.createOscillator();
      const sg = this.ctx.createGain();
      s.type = 'triangle';
      s.frequency.setValueAtTime(f + Math.random() * 90, t);
      sg.gain.setValueAtTime(0.001, t);
      sg.gain.linearRampToValueAtTime(0.2 * vol, t + 0.01);
      sg.gain.exponentialRampToValueAtTime(0.001, t + 0.34);
      s.connect(sg);
      sg.connect(bus);
      this.sendEcho(sg, 0.3);
      s.start(t);
      s.stop(t + 0.36);
    });
  }

  private playWeaponBundleSlot(
    weaponId: string,
    slot: 'fire' | 'explosion' | 'impact',
    opts?: { gain?: number; rateMin?: number; rateMax?: number; echoMix?: number },
  ): boolean {
    const audio = getWeaponAudioUrls(weaponId);
    const url = audio?.[slot] ?? null;
    if (!url) return false;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return false;
    if (!this.isChannelAllowed('world_sfx')) return false;
    const buf = this.weaponBuffers.get(url);
    if (!buf) return false;
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus('world_sfx');
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const rMin = opts?.rateMin ?? 0.96;
    const rMax = opts?.rateMax ?? 1.05;
    src.playbackRate.value = rMin + Math.random() * (rMax - rMin);
    const g = this.ctx.createGain();
    const vol = (opts?.gain ?? 0.9) * (audio?.volume ?? 0.9) * this.sfxVol * this.getDuckFactor();
    g.gain.setValueAtTime(Math.max(0.05, Math.min(1.15, vol)), now);
    src.connect(g);
    g.connect(bus);
    const echoSend = (opts?.echoMix ?? 0.14) > 0 ? this.sendEcho(g, opts?.echoMix ?? 0.14, 'world_sfx') : null;
    src.onended = () => {
      try {
        src.disconnect();
        g.disconnect();
        echoSend?.disconnect();
      } catch {
        // already disconnected
      }
    };
    try {
      src.start(now);
      return true;
    } catch {
      return false;
    }
  }

  /** Thunderous multi-layer explosion boom (Weapon Bundle MP3 + sub kick fallback) captured in recordings. */
  public playExplosion(strength = 0.9, opts?: { priority?: boolean; distanceScale?: number; weaponId?: string }): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('world_sfx')) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const priority = Boolean(opts?.priority);
    const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
    if (distScale <= 0.05) return;
    if (!priority && (!shouldTriggerCooldown(this.lastExplosionSfxAt, now, 0.16) || this.activeExplosionVoices >= 3)) return;
    if (priority && !shouldTriggerCooldown(this.lastExplosionSfxAt, now, 0.07)) return;
    this.lastExplosionSfxAt = now;
    if (opts?.weaponId) {
      if (this.playWeaponBundleSlot(opts.weaponId, 'explosion', { gain: Math.min(1.0, strength * distScale), echoMix: 0.22 })) {
        return;
      }
    }
    this.activeExplosionVoices += 1;

    const bus = this.getChannelBus('world_sfx');
    const voiceAtten = 1 / Math.sqrt(this.activeExplosionVoices);
    const s = Math.max(0.28, Math.min(1.0, strength)) * distScale * voiceAtten * this.sfxVol * this.getDuckFactor();

    // Layer 1: Chest-shaking sub-bass drop (118Hz -> 22Hz) with soft overdrive
    const sub = this.ctx.createOscillator();
    const subGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(118, now);
    sub.frequency.exponentialRampToValueAtTime(22, now + 0.62);
    const lowFilter = this.ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.setValueAtTime(340, now);
    lowFilter.frequency.exponentialRampToValueAtTime(52, now + 0.58);
    const shaper = this.ctx.createWaveShaper();
    shaper.curve = this.getDriveCurve(48);
    shaper.oversample = '2x';
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.84 * s, now + 0.008);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.66);
    sub.connect(lowFilter);
    lowFilter.connect(shaper);
    shaper.connect(subGain);
    subGain.connect(bus);
    this.sendEcho(subGain, 0.28);
    let releasedBoom = false;
    const releaseBoom = () => {
      if (releasedBoom) return;
      releasedBoom = true;
      this.activeExplosionVoices = Math.max(0, this.activeExplosionVoices - 1);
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

    const playedFolderBoom = this.playSfxFromFolders(['aksi/ledakan'], {
      gain: Math.min(1.0, 0.95 * distScale * voiceAtten + 0.1),
      rateMin: 0.91,
      rateMax: 1.06,
      echoMix: 0.26,
    });
    if (!playedFolderBoom) {
      // Layer 2: Supersonic initial blast crack
      this.triggerNoiseBurst('highpass', 1100, 260, 0.7, 0.16, 0.62 * s, 0.24, 34);
      // Layer 3: Roaring debris rumble tail
      this.triggerNoiseBurst('lowpass', 2100, 150, 0.9, 0.74, 0.68 * s, 0.34, 42);
    }

    // Auto-trigger real Gemini AI blast/scream reaction on big explosions (no manual click needed!)
    if (strength >= 0.62 && distScale >= 0.42 && shouldTriggerCooldown(this.lastAutoExplodeReactAt, now, 2.3)) {
      this.lastAutoExplodeReactAt = now;
      const pick = Math.random() < 0.52 ? 'blast' : 'scream';
      this.playVocalReaction(pick, { priority: priority, distanceScale: Math.min(1, distScale + 0.15) });
    }
  }

  /** Subtle warm fire crackle tick for burning vehicles. */
  public playFireCrackle(): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('world_sfx')) return;
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190 + Math.random() * 240, now);
    osc.frequency.exponentialRampToValueAtTime(70, now + 0.055);
    gain.gain.setValueAtTime(0.04 * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.getChannelBus('world_sfx'));
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /** Alternating kids-safe emergency siren pulse with distinct patterns for ambulance (hi-lo), police (yelp), and fire truck (horn/wail). */
  public playSirenPulse(
    kind: 'police_car' | 'fire_truck' | 'ambulance' = 'police_car',
    intensity = 1,
    channel: AudioChannel = 'siren',
  ): void {
    if (channel === 'siren' && this.eduCleanAudioMode) return;
    if (!this.isChannelAllowed(channel)) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    if (
      channel === 'siren' &&
      this.playSfxFromFolders(['kendaraan/sirene'], {
        gain: 0.68 * intensity,
        rateMin: 0.96,
        rateMax: 1.04,
        echoMix: 0.14,
        channel: 'siren',
      })
    ) {
      return;
    }
    const profile = resolveVehicleMovementSound(kind, kind === 'fire_truck' ? 'truck' : 'sedan');
    const now = this.ctx.currentTime;
    const bus = this.getChannelBus(channel);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const lo = profile.sirenLoHz ?? 620;
    const hi = profile.sirenHiHz ?? 880;
    const peak = 0.065 * intensity * this.sfxVol * (channel === 'edu_quiz' ? this.getChimeDuckFactor() : this.getDuckFactor());

    if (profile.sirenStyle === 'hilo') {
      // Classic 2-tone ambulance hi-lo ("NEE-NAW / WI-WO")
      osc.type = 'sine';
      osc.frequency.setValueAtTime(hi, now);
      osc.frequency.setValueAtTime(lo, now + 0.28);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.03);
      gain.gain.setValueAtTime(peak, now + 0.52);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);
      osc.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.18, channel);
      osc.start(now);
      osc.stop(now + 0.65);
    } else if (profile.sirenStyle === 'yelp') {
      // Fast sweeping police yelp ("WEE-OO-WEE-OO")
      osc.type = 'sawtooth';
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1850;
      osc.frequency.setValueAtTime(lo, now);
      osc.frequency.linearRampToValueAtTime(hi, now + 0.14);
      osc.frequency.linearRampToValueAtTime(lo, now + 0.28);
      osc.frequency.linearRampToValueAtTime(hi, now + 0.42);
      osc.frequency.linearRampToValueAtTime(lo, now + 0.56);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak * 0.78, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.58);
      osc.connect(filt);
      filt.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.16, channel);
      osc.start(now);
      osc.stop(now + 0.62);
    } else {
      // Deep resonant fire truck horn/wail
      osc.type = 'triangle';
      const osc2 = this.ctx.createOscillator();
      osc2.type = 'sawtooth';
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.value = 1280;
      osc.frequency.setValueAtTime(lo, now);
      osc.frequency.linearRampToValueAtTime(hi, now + 0.34);
      osc.frequency.linearRampToValueAtTime(lo, now + 0.7);
      osc2.frequency.setValueAtTime(lo * 0.5, now);
      osc2.frequency.linearRampToValueAtTime(hi * 0.5, now + 0.34);
      osc2.frequency.linearRampToValueAtTime(lo * 0.5, now + 0.7);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(peak * 0.9, now + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.74);
      osc.connect(filt);
      osc2.connect(filt);
      filt.connect(gain);
      gain.connect(bus);
      this.sendEcho(gain, 0.22, channel);
      osc.start(now);
      osc2.start(now);
      osc.stop(now + 0.78);
      osc2.stop(now + 0.78);
    }
  }

  /** Pressurized water hose whoosh while a fire truck extinguishes flames. */
  public playWaterSpray(): void {
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    if (!shouldTriggerCooldown(this.lastWaterSfxAt, now, 0.16)) return;
    this.lastWaterSfxAt = now;
    if (this.playSfxFromFolders(['kendaraan/semprot_air'], { gain: 0.62, rateMin: 0.95, rateMax: 1.08, echoMix: 0.12 })) {
      return;
    }
    const bufLen = Math.floor(this.ctx.sampleRate * 0.18);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      ch[i] = (Math.random() * 2 - 1) * 0.85;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1650 + Math.random() * 350, now);
    filter.Q.value = 0.85;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.06 * this.sfxVol * this.getDuckFactor(), now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.sfxGainNode ?? this.masterGain);
    src.start(now);
  }

  /** Thunderous rolling sky rumble during lightning strikes. */
  public playThunder(): void {
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    if (this.playSfxFromFolders(['dunia/petir'], { gain: 0.96, rateMin: 0.9, rateMax: 1.05, echoMix: 0.34 })) {
      return;
    }
    const vol = this.sfxVol * this.getDuckFactor();
    this.triggerSubKick(92, 22, 1.1, 0.72 * vol, 32);
    this.triggerNoiseBurst('highpass', 1400, 320, 0.7, 0.22, 0.44 * vol, 0.34, 24);
    this.triggerNoiseBurst('lowpass', 320, 48, 0.8, 1.35, 0.65 * vol, 0.4, 28);
  }

  /** Multi-layer modern procedural weapon fire audio (sub kick + crack noise + drive + echo). */
  public playWeaponFire(
    kind: WeaponAudioKind,
    opts?: { priority?: boolean; distanceScale?: number },
  ): void {
    if (this.eduCleanAudioMode || !this.isChannelAllowed('world_sfx')) return;
    if (!this.ensureContextReady() || !this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const priority = Boolean(opts?.priority);
    const distScale = Math.max(0, Math.min(1, opts?.distanceScale ?? 1));
    if (distScale <= 0.05) return;
    if (!priority && (!shouldTriggerCooldown(this.lastWeaponSfxAt, now, 0.08) || this.activeWeaponVoices >= 5)) return;
    if (priority && !shouldTriggerCooldown(this.lastWeaponSfxAt, now, 0.045)) return;
    this.lastWeaponSfxAt = now;
    // Prefer real downloaded Weapon Bundle MP3 from `src/weapons/<id>/sfx/fire.mp3`
    if (this.playWeaponBundleSlot(kind, 'fire', { gain: Math.min(1.0, 0.92 * distScale + 0.08), echoMix: 0.12 })) {
      return;
    }
    if (kind === 'water_cannon') {
      this.playWaterSpray();
      return;
    }
    this.activeWeaponVoices += 1;

    const voiceAtten = 1 / Math.sqrt(this.activeWeaponVoices);
    const vol = this.sfxVol * this.getDuckFactor() * distScale * voiceAtten;
    const spec = getWeaponLayerSpec(kind);
    const bus = this.getChannelBus('world_sfx');

    // Layer 1: Punchy sub-bass kick
    this.triggerSubKick(
      spec.subStartHz * (0.94 + Math.random() * 0.12),
      spec.subEndHz,
      spec.subDur,
      spec.subGain * vol * 0.78,
      Math.min(44, spec.driveAmount),
    );

    // If user dropped real weapon audio clips in public/sfx/aksi/tembakan/**, play random anti-repeat clip!
    if (
      this.playSfxFromFolders(getWeaponSfxFolderCandidates(kind), {
        gain: Math.min(1.0, 0.88 * distScale * voiceAtten + 0.08),
        rateMin: 0.94,
        rateMax: 1.07,
        echoMix: spec.echoMix,
      })
    ) {
      this.activeWeaponVoices = Math.max(0, this.activeWeaponVoices - 1);
      return;
    }

    // Layer 2: Sharp noise transient crack / blast whoosh
    this.triggerNoiseBurst(
      spec.crackType,
      spec.crackFreq * (0.92 + Math.random() * 0.16),
      spec.crackEndFreq,
      spec.crackQ,
      spec.crackDur,
      spec.crackGain * vol * 0.72,
      spec.echoMix,
      spec.driveAmount * 0.7,
    );

    // Layer 3: Waveshaped harmonic character body + slapback echo
    const osc = this.ctx.createOscillator();
    osc.type = spec.bodyWave;
    osc.frequency.setValueAtTime(spec.bodyStartHz * (0.95 + Math.random() * 0.1), now);
    if (spec.bodyMidHz !== undefined) {
      osc.frequency.linearRampToValueAtTime(spec.bodyMidHz, now + spec.bodyDur * 0.35);
    }
    osc.frequency.exponentialRampToValueAtTime(Math.max(24, spec.bodyEndHz), now + spec.bodyDur);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(spec.bodyGain * vol * 0.72, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.001, now + spec.bodyDur);

    if (spec.driveAmount > 0) {
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this.getDriveCurve(spec.driveAmount);
      shaper.oversample = '2x';
      osc.connect(shaper);
      shaper.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(bus);
    this.sendEcho(gain, spec.echoMix);
    let releasedWeapon = false;
    const releaseWeapon = () => {
      if (releasedWeapon) return;
      releasedWeapon = true;
      this.activeWeaponVoices = Math.max(0, this.activeWeaponVoices - 1);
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

  public playUiClick(): void {
    if (!this.started || !this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 540;
    gain.gain.setValueAtTime(0.045 * this.sfxVol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  public tickTurnSignal(active: boolean, elapsedSec: number): void {
    if (!active || !this.started || !this.ctx || !this.masterGain || this.muted) return;
    if (elapsedSec - this.lastTickTime >= 0.45) {
      this.lastTickTime = elapsedSec;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = 780;
      gain.gain.setValueAtTime(0.018 * this.sfxVol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(now);
      osc.stop(now + 0.03);
    }
  }

  public attachMusicElement(el: HTMLAudioElement | null): void {
    if (!el) return; // Ignore transient React ref cleanups so music stays attached across re-renders
    this.musicEl = el;
    if (this.started) {
      this.connectMusicElementToGraph(el);
    } else {
      el.muted = this.muted;
      el.volume = clampVolumeUnit(this.musicVol * this.musicFade);
    }
  }

  /** Plays a pure Web Audio preview (zero TTS) so users can test thunderous SFX & vocal reactions before recording. */
  public playSfxPreview(
    kind: 'shot' | 'explosion' | 'crash' | 'scream' | 'groan' | 'rage' | 'yelp' | 'cheer' | 'letter',
  ): void {
    this.unlock();
    if (this.muted) return;
    switch (kind) {
      case 'shot':
        this.playWeaponFire('bazoka_blok', { priority: true, distanceScale: 1 });
        break;
      case 'explosion':
        this.playExplosion(1.0, { priority: true, distanceScale: 1 });
        break;
      case 'crash':
        this.playCrash(1.0);
        break;
      case 'letter':
        this.playEduChime(getLetterNoteFreq('A'));
        this.playSfxFromFolders([buildLetterSfxKey('A', 'id'), buildLetterSfxKey('A', 'en')], {
          gain: 0.96,
          rateMin: 0.99,
          rateMax: 1.01,
          echoMix: 0.08,
        });
        break;
      default:
        this.playVocalReaction(kind, { priority: true, distanceScale: 1 });
        break;
    }
  }

  public dispose(): void {
    this.setHorn(false);
    const oldCtx = this.ctx;
    try {
      this.engineOsc?.stop();
      this.engineSubOsc?.stop();
      void oldCtx?.close();
    } catch {
      // ignore
    }
    this.resetRuntimeStateForNewContext(false);
    this.started = false;
  }
}

export interface EngineAudioCandidate {
  assetId?: string;
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
  isCharacter?: boolean;
}

export interface ActiveEngineDecision {
  active: boolean;
  assetId?: string;
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
}

/**
 * Picks the best WebM MediaRecorder MIME type with Opus audio support first
 * so recorded videos always preserve synchronized sound.
 */
export function pickRecordMimeType(isSupported: (mime: string) => boolean): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm;codecs=vp9',
    'video/webm',
  ];
  for (const mime of candidates) {
    if (isSupported(mime)) return mime;
  }
  return 'video/webm';
}

export interface RecordMimeSelection {
  mimeType: string;
  format: 'mp4' | 'webm';
  fellBack: boolean;
}

/** Ordered MediaRecorder MIME candidates prioritizing codecs WITH audio tracks whenever audio is present */
export function getRecordMimeCandidates(preferredFormat: 'mp4' | 'webm', hasAudio = true): string[] {
  const mp4WithAudio = [
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1.4D401F,mp4a.40.2',
    'video/mp4;codecs=avc1.640028,mp4a.40.2',
    'video/mp4;codecs=avc1.42001E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1,opus',
    'video/mp4;codecs=vp9,opus',
  ];
  const mp4VideoOnly = ['video/mp4;codecs=avc1', 'video/mp4'];
  const webmWithAudio = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus'];
  const webmVideoOnly = ['video/webm;codecs=vp9', 'video/webm'];

  if (preferredFormat === 'mp4') {
    return hasAudio
      ? [...mp4WithAudio, ...webmWithAudio, ...mp4VideoOnly, ...webmVideoOnly]
      : [...mp4WithAudio, ...mp4VideoOnly, ...webmWithAudio, ...webmVideoOnly];
  }
  return hasAudio
    ? [...webmWithAudio, ...webmVideoOnly]
    : [...webmWithAudio, ...webmVideoOnly];
}

/**
 * Picks the best supported MediaRecorder MIME type matching preferred format ('mp4' | 'webm').
 * Never fakes an MP4 extension if the browser only supports WebM.
 */
export function pickRecordMimeTypeForFormat(
  isSupported: (mime: string) => boolean,
  preferredFormat: 'mp4' | 'webm',
  hasAudio = true,
): RecordMimeSelection {
  const candidates = getRecordMimeCandidates(preferredFormat, hasAudio);
  for (const mime of candidates) {
    if (isSupported(mime)) {
      const actualFormat: 'mp4' | 'webm' = mime.startsWith('video/mp4') ? 'mp4' : 'webm';
      return {
        mimeType: mime,
        format: actualFormat,
        fellBack: preferredFormat === 'mp4' && actualFormat !== 'mp4',
      };
    }
  }
  return {
    mimeType: 'video/webm',
    format: 'webm',
    fellBack: preferredFormat === 'mp4',
  };
}

/**
 * Unified engine sound arbiter across Manual, Spelling (Mode Eja/Baca),
 * Auto-Track/Waypoints (RUN), and Rescue Story modes so autonomous vehicles
 * always emit realistic engine RPM audio instead of going silent.
 */
export function resolveActiveEngineAudio(input: {
  mode: 'editor' | 'play';
  paused: boolean;
  guessSoundActive?: boolean;
  spellingActive: boolean;
  spellingRunner?: EngineAudioCandidate | null;
  rescueActive: boolean;
  rescueActIndex?: number;
  runActive: boolean;
  autoRunMovers: EngineAudioCandidate[];
  manualVehicle?: EngineAudioCandidate | null;
}): ActiveEngineDecision {
  // Strict Audio Sandbox: never emit engine sound in Editor, Paused, or Tebak Suara!
  if (input.mode !== 'play' || input.paused || input.guessSoundActive) {
    return { active: false, soundClass: 'truck', speedAbs: 0, maxSpeed: 20 };
  }
  const MIN_MOVE_SPEED = 0.25;
  if (input.spellingActive && input.spellingRunner) {
    const moving = !input.spellingRunner.isCharacter && Math.abs(input.spellingRunner.speedAbs) >= MIN_MOVE_SPEED;
    return {
      active: moving,
      assetId: input.spellingRunner.assetId,
      soundClass: input.spellingRunner.soundClass,
      speedAbs: moving ? Math.abs(input.spellingRunner.speedAbs) : 0,
      maxSpeed: Math.max(5, input.spellingRunner.maxSpeed),
    };
  }
  if (input.rescueActive && (input.rescueActIndex ?? 0) > 0) {
    return {
      active: true,
      assetId: 'cargo_truck',
      soundClass: 'truck',
      speedAbs: 8.5,
      maxSpeed: 18,
    };
  }
  if (input.runActive && input.autoRunMovers.length > 0) {
    let best: EngineAudioCandidate | null = null;
    for (let i = 0; i < input.autoRunMovers.length; i++) {
      const m = input.autoRunMovers[i];
      if (!m.isCharacter && Math.abs(m.speedAbs) >= MIN_MOVE_SPEED) {
        if (!best || Math.abs(m.speedAbs) > Math.abs(best.speedAbs)) {
          best = m;
        }
      }
    }
    if (best) {
      return {
        active: true,
        assetId: best.assetId,
        soundClass: best.soundClass,
        speedAbs: Math.abs(best.speedAbs),
        maxSpeed: Math.max(5, best.maxSpeed),
      };
    }
  }
  if (
    input.manualVehicle &&
    !input.manualVehicle.isCharacter &&
    Math.abs(input.manualVehicle.speedAbs) >= MIN_MOVE_SPEED
  ) {
    return {
      active: true,
      assetId: input.manualVehicle.assetId,
      soundClass: input.manualVehicle.soundClass,
      speedAbs: Math.abs(input.manualVehicle.speedAbs),
      maxSpeed: Math.max(5, input.manualVehicle.maxSpeed),
    };
  }
  return { active: false, soundClass: 'sedan', speedAbs: 0, maxSpeed: 20 };
}

export const _unusedVecRef = new THREE.Vector3();
