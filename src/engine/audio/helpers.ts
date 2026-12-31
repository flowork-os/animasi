import { normalizeAlphabetLetter } from '../../sim/pluggable.ts';
import { resolveCreatureSoundProfile } from '../../sim/animalSoundSynth.ts';
import type { EngineSoundClass } from '../../sim/types.ts';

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

export interface EngineAudioCandidate {
  assetId?: string;
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
  isCharacter?: boolean;
  distanceScale?: number;
  worldPos?: { x: number; y: number; z: number };
}

export interface ActiveEngineDecision {
  active: boolean;
  assetId?: string;
  soundClass: EngineSoundClass;
  speedAbs: number;
  maxSpeed: number;
  distanceScale?: number;
  worldPos?: { x: number; y: number; z: number };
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
  guessSoundHost?: EngineAudioCandidate | null;
  colorTunnelActive?: boolean;
  colorTunnelHost?: EngineAudioCandidate | null;
  garageMatchActive?: boolean;
  garageMatchHost?: EngineAudioCandidate | null;
  convoyOrderActive?: boolean;
  convoyOrderHost?: EngineAudioCandidate | null;
  spellingActive: boolean;
  spellingRunner?: EngineAudioCandidate | null;
  rescueActive: boolean;
  rescueActIndex?: number;
  runActive: boolean;
  autoRunMovers: EngineAudioCandidate[];
  manualVehicle?: EngineAudioCandidate | null;
}): ActiveEngineDecision {
  // Strict Audio Sandbox: never emit engine sound in Editor or Paused
  if (input.mode !== 'play' || input.paused) {
    return { active: false, soundClass: 'truck', speedAbs: 0, maxSpeed: 20 };
  }
  const MIN_MOVE_SPEED = 0.25;
  if (input.guessSoundActive) {
    if (input.guessSoundHost && !input.guessSoundHost.isCharacter && Math.abs(input.guessSoundHost.speedAbs) >= MIN_MOVE_SPEED) {
      return {
        active: true,
        assetId: input.guessSoundHost.assetId,
        soundClass: input.guessSoundHost.soundClass,
        speedAbs: Math.abs(input.guessSoundHost.speedAbs),
        maxSpeed: Math.max(5, input.guessSoundHost.maxSpeed),
        distanceScale: input.guessSoundHost.distanceScale,
        worldPos: input.guessSoundHost.worldPos,
      };
    }
    return { active: false, soundClass: 'truck', speedAbs: 0, maxSpeed: 20 };
  }
  if (input.colorTunnelActive) {
    if (input.colorTunnelHost && !input.colorTunnelHost.isCharacter && Math.abs(input.colorTunnelHost.speedAbs) >= MIN_MOVE_SPEED) {
      return {
        active: true,
        assetId: input.colorTunnelHost.assetId,
        soundClass: input.colorTunnelHost.soundClass,
        speedAbs: Math.abs(input.colorTunnelHost.speedAbs),
        maxSpeed: Math.max(5, input.colorTunnelHost.maxSpeed),
        distanceScale: input.colorTunnelHost.distanceScale,
        worldPos: input.colorTunnelHost.worldPos,
      };
    }
    return { active: false, soundClass: 'sedan', speedAbs: 0, maxSpeed: 20 };
  }
  if (input.garageMatchActive) {
    if (input.garageMatchHost && !input.garageMatchHost.isCharacter && Math.abs(input.garageMatchHost.speedAbs) >= MIN_MOVE_SPEED) {
      return {
        active: true,
        assetId: input.garageMatchHost.assetId,
        soundClass: input.garageMatchHost.soundClass,
        speedAbs: Math.abs(input.garageMatchHost.speedAbs),
        maxSpeed: Math.max(5, input.garageMatchHost.maxSpeed),
        distanceScale: input.garageMatchHost.distanceScale,
        worldPos: input.garageMatchHost.worldPos,
      };
    }
    return { active: false, soundClass: 'sedan', speedAbs: 0, maxSpeed: 20 };
  }
  if (input.convoyOrderActive) {
    if (input.convoyOrderHost && !input.convoyOrderHost.isCharacter && Math.abs(input.convoyOrderHost.speedAbs) >= MIN_MOVE_SPEED) {
      return {
        active: true,
        assetId: input.convoyOrderHost.assetId,
        soundClass: input.convoyOrderHost.soundClass,
        speedAbs: Math.abs(input.convoyOrderHost.speedAbs),
        maxSpeed: Math.max(5, input.convoyOrderHost.maxSpeed),
        distanceScale: input.convoyOrderHost.distanceScale,
        worldPos: input.convoyOrderHost.worldPos,
      };
    }
    return { active: false, soundClass: 'tractor', speedAbs: 0, maxSpeed: 20 };
  }
  if (input.spellingActive && input.spellingRunner) {
    const moving = !input.spellingRunner.isCharacter && Math.abs(input.spellingRunner.speedAbs) >= MIN_MOVE_SPEED;
    return {
      active: moving,
      assetId: input.spellingRunner.assetId,
      soundClass: input.spellingRunner.soundClass,
      speedAbs: moving ? Math.abs(input.spellingRunner.speedAbs) : 0,
      maxSpeed: Math.max(5, input.spellingRunner.maxSpeed),
      distanceScale: input.spellingRunner.distanceScale,
      worldPos: input.spellingRunner.worldPos,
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
        distanceScale: best.distanceScale,
        worldPos: best.worldPos,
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
      distanceScale: input.manualVehicle.distanceScale,
      worldPos: input.manualVehicle.worldPos,
    };
  }
  return { active: false, soundClass: 'sedan', speedAbs: 0, maxSpeed: 20 };
}
