import type {
  ModeAdsPolicy,
  ModeAntiDuplicatePolicy,
  ModeAudioPolicy,
  ModeCameraPolicy,
  ModeCategory,
  ModeHudPolicy,
  ModePlayerPolicy,
  ModeRecordingPolicy,
  ModeWorldPolicy,
} from '../sim/modeSandbox.ts';

export const MODE_FOLDER_CATEGORIES = ['core', 'play', 'action', 'edu', 'challenge'] as const;
export type ModeFolderCategory = (typeof MODE_FOLDER_CATEGORIES)[number];

export interface ModeFolderManifest {
  schemaVersion: 1;
  id: string;
  label: string;
  category: ModeFolderCategory;
  status: 'active' | 'planned';
  description: string;
  world?: Partial<ModeWorldPolicy>;
  player?: Partial<ModePlayerPolicy>;
  audio?: Partial<ModeAudioPolicy>;
  camera?: Partial<ModeCameraPolicy>;
  hud?: Partial<ModeHudPolicy>;
  ads?: Partial<ModeAdsPolicy>;
  recording?: Partial<ModeRecordingPolicy>;
  antiDuplicate?: Partial<ModeAntiDuplicatePolicy>;
}

export interface ModeLifecycleContext {
  sessionSeq: number;
  payload?: unknown;
  flushTransientAudio: () => void;
  clearTransientCaches: () => void;
  log?: (event: string, modeId: string) => void;
}

/**
 * Plug-and-play Mode Plugin contract (`1 Mode = 1 Folder`).
 * Adding/removing a folder under `src/modes/<id>/` cleanly registers/unregisters the mode
 * without touching any other mode.
 */
export interface ModePlugin {
  readonly id: string;
  readonly manifest: ModeFolderManifest;
  onEnter?(ctx: ModeLifecycleContext): void;
  onTick?(ctx: ModeLifecycleContext, dt: number): void;
  onExit?(ctx: ModeLifecycleContext): void;
}

export interface ResolvedModeFolderProfile {
  id: string;
  label: string;
  category: ModeFolderCategory;
  status: 'active' | 'planned';
  description: string;
  world: ModeWorldPolicy;
  player: ModePlayerPolicy;
  audio: ModeAudioPolicy;
  camera: ModeCameraPolicy;
  hud: ModeHudPolicy;
  ads: ModeAdsPolicy;
  recording: ModeRecordingPolicy;
  antiDuplicate: ModeAntiDuplicatePolicy;
}

export function mapFolderCategoryToSandboxCategory(cat: ModeFolderCategory): ModeCategory {
  if (cat === 'challenge') return 'action';
  return cat;
}
