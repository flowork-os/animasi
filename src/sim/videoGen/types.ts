import type { EpisodeLang } from '../eduAutoDirector.ts';
import type { SceneMoodId } from '../sceneDirector/types.ts';

export type VideoGenAspect = '16:9' | '9:16' | '21:9';
export type VideoGenResolution = '720p' | '1080p' | '2k' | '4k' | '8k';
export type VideoGenFps = 30 | 60;
export type VideoGenMuxCodec = 'avc' | 'hevc' | 'vp9' | 'av1';

export type VideoGenMode =
  | 'az'
  | 'shapes'
  | 'custom_az'
  | 'spell'
  | 'quiz'
  | 'guess_sound'
  | 'shadow_quiz'
  | 'colors'
  | 'garage_match'
  | 'convoy_order'
  | 'battle'
  | 'crash_race'
  | 'crash_edu_race'
  | 'escape_run'
  | 'tug_of_war'
  | 'domino_chain'
  | 'squeeze_gate'
  | 'fragile_bridge'
  | 'rescue_team'
  | 'track'
  | 'vclip';

export interface VideoGenConfig {
  mode: VideoGenMode;
  mapId: string | 'random';
  actorId?: string | 'random';
  lang: EpisodeLang;
  moodId?: SceneMoodId;
  customAzInput?: string;
  customWordInput?: string;
  aspect: VideoGenAspect;
  resolution: VideoGenResolution;
  fps: VideoGenFps;
  durationSec: number;
  includeAudio: boolean;
  includeMusic: boolean;
  includeHook?: boolean;
  streamToDisk?: boolean;
  musicUrl?: string;
  seed?: number;
  outputName?: string;
}

export interface VideoGenPlan {
  width: number;
  height: number;
  fps: VideoGenFps;
  dt: number;
  durationSec: number;
  totalFrames: number;
  videoBitrateBps: number;
  audioBitrateBps: number;
  estimatedSizeMb: number;
  fileName: string;
  mobileWarning: boolean;
  highResWarning: boolean;
  recommendStreaming: boolean;
  resolutionLabel: string;
}

export type VideoGenPhase =
  | 'idle'
  | 'preparing'
  | 'rendering_frames'
  | 'mixing_audio'
  | 'muxing'
  | 'downloading'
  | 'done'
  | 'cancelled'
  | 'error';

export interface VideoGenProgress {
  phase: VideoGenPhase;
  frame: number;
  totalFrames: number;
  elapsedSec: number;
  etaSec: number;
  percent: number;
  message: string;
  storageMode?: 'stream' | 'memory';
  batchIndex?: number;
  batchTotal?: number;
  batchTitle?: string;
  batchCompleted?: number;
  batchFailed?: number;
}

export interface AudioCueEvent {
  id: string;
  startTimeSec: number;
  url: string;
  volume: number;
  duckMusic: boolean;
  kind: 'voice' | 'sfx' | 'music';
}

export interface DuckWindow {
  startSec: number;
  endSec: number;
  gain: number;
}

export interface VideoGenCapabilities {
  supported: boolean;
  hasVideoEncoder: boolean;
  hasAudioEncoder: boolean;
  hasOfflineAudio: boolean;
  preferredVideoCodec: string;
  preferredVideoMuxCodec?: VideoGenMuxCodec;
  preferredAudioCodec: string;
  preferredAudioMuxCodec?: 'aac' | 'opus';
  preferredAudioSampleRate?: number;
  supportsFileStream?: boolean;
  reason?: string;
}
