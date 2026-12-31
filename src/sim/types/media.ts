import type {
  EduLanguage,
  LightMode,
  RecordResolution,
  SpellingCinematicShot,
  TurnSignal,
} from './primitives.ts';

export interface RecordedFrame {
  t: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pitch?: number;
  roll?: number;
  speed?: number;
  horn?: boolean;
  lightMode?: LightMode;
  turnSignal?: TurnSignal;
}

export interface RecordedLayer {
  id: string;
  objectId?: string;
  assetId?: string;
  name: string;
  color: string;
  frames: RecordedFrame[];
  durationSec?: number;
  duration?: number;
  visible?: boolean;
  enabled?: boolean;
}

export interface VideoClip {
  id: string;
  name: string;
  url: string;
  blob?: Blob;
  mimeType: string;
  format?: string;
  width?: number;
  height?: number;
  sizeBytes: number;
  durationSec: number;
  createdAt: number;
  aspect: '16:9' | '9:16';
  resolution?: RecordResolution;
  thumbnailUrl?: string;
  thumbnailDataUrl?: string;
  youtubeMeta?: { title?: string; description?: string; tags?: string[]; hashtags?: string[]; thumbnailHeadline?: string; thumbnailBadge?: string; lang?: string };
}

export interface MusicTrackItem {
  id: string;
  title?: string;
  name?: string;
  file?: string;
  url: string;
  source: 'folder' | 'upload';
  artist?: string;
  durationSec?: number;
  sizeBytes?: number;
  mimeType?: string;
}

export interface SpellingSettings {
  active: boolean;
  rawInput: string;
  secondsPerLetter: number;
  celebrateSec: number;
  voiceLang: EduLanguage;
  wordIndex: number;
  tourMode?: 'spell' | 'az' | 'shapes' | 'colors' | 'numbers' | string;
  customAzInput?: string;
  tourActorId?: string;
  cinematicShot?: SpellingCinematicShot;
  rerollSeed?: number;
  [key: string]: unknown;
}

export interface WordPlaylist {
  id: string;
  name: string;
  words: string[];
  rawInput: string;
  createdAt?: number;
  builtIn?: boolean;
}

export interface QuizState {
  active: boolean;
  score: number;
  streak: number;
  targetObjectId: string | null;
  targetKind: 'letter' | 'number' | 'shape' | 'animal' | 'color' | null;
  promptEn: string;
  promptId: string;
  targetLabel: string;
  targetColor: string;
  lastResult: 'correct' | 'wrong' | null;
}

export interface LiveStudioSettings {
  active: boolean;
  aspect: '16:9' | '9:16';
  autoCamera: boolean;
  camIntervalSec: number;
  autoDayNight: boolean;
  dayCycleMin: number;
  autoResetDestructibles: boolean;
  resetIntervalSec: number;
  autoSceneRotation: boolean;
  sceneIntervalMin: number;
  eduLanguage: EduLanguage;
  brandWatermark: string;
  showTitleBanner: string;
  visualTheme: string;
  antiStuck: boolean;
  [key: string]: unknown;
}
