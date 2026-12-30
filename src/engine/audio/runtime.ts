import type { EngineSoundClass } from '../../sim/types.ts';
import type { AudioChannel, AudioSandboxScope } from '../../sim/audioSandbox.ts';
import type { ModeAudioPolicy } from '../../sim/modeSandbox.ts';

export interface SfxPlayOptions {
  gain?: number;
  rateMin?: number;
  rateMax?: number;
  echoMix?: number;
  isVocal?: boolean;
  isEduVoice?: boolean;
  channel?: AudioChannel;
}

export interface AudioRuntime {
  ctx: AudioContext | null;
  masterGain: GainNode | null;
  engineGain: GainNode | null;
  engineOsc: OscillatorNode | null;
  engineSubOsc: OscillatorNode | null;
  engineFilter: BiquadFilterNode | null;
  ambientGain: GainNode | null;
  ambientFilter: BiquadFilterNode | null;
  started: boolean;
  muted: boolean;
  masterVol: number;
  engineVol: number;
  sfxVol: number;
  ambientVol: number;
  musicVol: number;
  currentClass: EngineSoundClass;
  currentAssetId: string | null;
  engineWhineOsc: OscillatorNode | null;
  engineWhineGain: GainNode | null;
  engineNoiseFilter: BiquadFilterNode | null;
  engineNoiseGain: GainNode | null;
  realEngineLoopSource: AudioBufferSourceNode | null;
  realEngineLoopGain: GainNode | null;
  realEngineLoopAssetId: string | null;
  lastEnginePulseAt: number;
  prevEngineSpeedAbs: number;
  lastAirBrakeAt: number;
  lastTrailerRattleAt: number;
  lastStepAtByAsset: Map<string, number>;
  stepSideToggle: Map<string, number>;
  lastMovingSirenAt: Map<string, number>;
  hornOsc: OscillatorNode | null;
  hornGain: GainNode | null;
  lastTickTime: number;
  autoDucking: boolean;
  musicPlaying: boolean;
  speechDuckUntil: number;
  speechDuckTimer: number | null;
  limiter: DynamicsCompressorNode | null;
  sfxGainNode: GainNode | null;
  sfxLimiter: DynamicsCompressorNode | null;
  sandboxScope: AudioSandboxScope;
  activeAudioPolicy: ModeAudioPolicy | null;
  ambientAllowed: boolean;
  engineBus: GainNode | null;
  sirenBus: GainNode | null;
  vocalBus: GainNode | null;
  worldSfxBus: GainNode | null;
  stepBus: GainNode | null;
  eduBus: GainNode | null;
  sandboxTimers: Map<AudioChannel, number[]>;
  lastWeaponSfxAt: number;
  lastExplosionSfxAt: number;
  lastWaterSfxAt: number;
  activeWeaponVoices: number;
  activeExplosionVoices: number;
  activeVocalVoices: number;
  vocalSeq: number;
  lastVocalAtByKind: Record<string, number>;
  noiseBuffer: AudioBuffer | null;
  driveCurves: Map<number, Float32Array<ArrayBuffer>>;
  echoInput: GainNode | null;
  sfxBuffers: Map<string, AudioBuffer[]>;
  entityBuffers: Map<string, AudioBuffer>;
  weaponBuffers: Map<string, AudioBuffer>;
  lastSfxIdxByFolder: Map<string, number>;
  sfxLoadPromise: Promise<number> | null;
  lastAutoExplodeReactAt: number;
  lastAutoCrashReactAt: number;
  musicEl: HTMLAudioElement | null;
  musicBus: GainNode | null;
  musicFade: number;
  lastAppliedMusicGain: number;
  lastAppliedMasterGain: number;
  recordDest: MediaStreamAudioDestinationNode | null;
  musicSourceMap: WeakMap<HTMLAudioElement, { ctx: AudioContext; node: MediaElementAudioSourceNode }>;
  onContextReset: (() => void) | null;
  recordKeepaliveOsc: OscillatorNode | null;
  recordKeepaliveGain: GainNode | null;
  musicBufferCache: Map<string, AudioBuffer>;
  musicBufferSource: AudioBufferSourceNode | null;
  musicBufferUrl: string | null;
  musicBufferStartedAtCtxTime: number;
  musicBufferOffsetSec: number;
  musicBufferDurationSec: number;
  musicBufferLoop: boolean;
  musicBufferPlaying: boolean;
  musicBufferSeq: number;
  musicBufferOnEnded: (() => void) | null;
  ctxStateChangeHandler: (() => void) | null;
  lastCtxStateResumeAtMs: number;
  lastCrashAt: number;
  lastScreamAt: number;
  lastLetterVoiceAt: number;
  ttsSuppressed: boolean;
  vocalReactionsSuppressed: boolean;
  eduCleanAudioMode: boolean;
  safeRecordNoTts: boolean;
  ttsSpeakSeq: number;
  lastQuizPraiseAt: number;
  activeEduVoiceNodes: Set<AudioBufferSourceNode>;
}

export function createAudioRuntime(): AudioRuntime {
  return {
    ctx: null,
    masterGain: null,
    engineGain: null,
    engineOsc: null,
    engineSubOsc: null,
    engineFilter: null,
    ambientGain: null,
    ambientFilter: null,
    started: false,
    muted: false,
    masterVol: 0.7,
    engineVol: 0.45,
    sfxVol: 0.7,
    ambientVol: 0.2,
    musicVol: 0.55,
    currentClass: 'truck',
    currentAssetId: null,
    engineWhineOsc: null,
    engineWhineGain: null,
    engineNoiseFilter: null,
    engineNoiseGain: null,
    realEngineLoopSource: null,
    realEngineLoopGain: null,
    realEngineLoopAssetId: null,
    lastEnginePulseAt: 0,
    prevEngineSpeedAbs: 0,
    lastAirBrakeAt: 0,
    lastTrailerRattleAt: 0,
    lastStepAtByAsset: new Map(),
    stepSideToggle: new Map(),
    lastMovingSirenAt: new Map(),
    hornOsc: null,
    hornGain: null,
    lastTickTime: 0,
    autoDucking: true,
    musicPlaying: false,
    speechDuckUntil: 0,
    speechDuckTimer: null,
    limiter: null,
    sfxGainNode: null,
    sfxLimiter: null,
    sandboxScope: 'editor',
    activeAudioPolicy: null,
    ambientAllowed: true,
    engineBus: null,
    sirenBus: null,
    vocalBus: null,
    worldSfxBus: null,
    stepBus: null,
    eduBus: null,
    sandboxTimers: new Map(),
    lastWeaponSfxAt: 0,
    lastExplosionSfxAt: 0,
    lastWaterSfxAt: 0,
    activeWeaponVoices: 0,
    activeExplosionVoices: 0,
    activeVocalVoices: 0,
    vocalSeq: 0,
    lastVocalAtByKind: {},
    noiseBuffer: null,
    driveCurves: new Map(),
    echoInput: null,
    sfxBuffers: new Map(),
    entityBuffers: new Map(),
    weaponBuffers: new Map(),
    lastSfxIdxByFolder: new Map(),
    sfxLoadPromise: null,
    lastAutoExplodeReactAt: -99,
    lastAutoCrashReactAt: -99,
    musicEl: null,
    musicBus: null,
    musicFade: 1,
    lastAppliedMusicGain: -1,
    lastAppliedMasterGain: -1,
    recordDest: null,
    musicSourceMap: new WeakMap(),
    onContextReset: null,
    recordKeepaliveOsc: null,
    recordKeepaliveGain: null,
    musicBufferCache: new Map(),
    musicBufferSource: null,
    musicBufferUrl: null,
    musicBufferStartedAtCtxTime: 0,
    musicBufferOffsetSec: 0,
    musicBufferDurationSec: 0,
    musicBufferLoop: false,
    musicBufferPlaying: false,
    musicBufferSeq: 0,
    musicBufferOnEnded: null,
    ctxStateChangeHandler: null,
    lastCtxStateResumeAtMs: 0,
    lastCrashAt: 0,
    lastScreamAt: 0,
    lastLetterVoiceAt: 0,
    ttsSuppressed: false,
    vocalReactionsSuppressed: false,
    eduCleanAudioMode: false,
    safeRecordNoTts: false,
    ttsSpeakSeq: 0,
    lastQuizPraiseAt: 0,
    activeEduVoiceNodes: new Set(),
  };
}
