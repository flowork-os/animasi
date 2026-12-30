import rawManifest from './modeManifests.json' with { type: 'json' };
import modeDefaultsJson from '../modes/defaults.json' with { type: 'json' };
import { MODE_FOLDER_MANIFESTS } from '../modes/registry.generated.ts';
import type { AudioChannel, AudioSandboxScope } from './audioSandbox.ts';

export type ModeId =
  | 'editor'
  | 'paused'
  | 'play_free'
  | 'play_auto_run'
  | 'battle'
  | 'edu_spelling'
  | 'edu_quiz'
  | 'edu_color_tunnel'
  | 'edu_counting_drop'
  | 'edu_rescue'
  | 'edu_guess_sound'
  | 'edu_traffic_light'
  | 'edu_math_race'
  | 'edu_compare_race'
  | 'edu_habitat_sort';

export type ModeCategory = 'core' | 'play' | 'action' | 'edu';

export type BackgroundMoversPolicy =
  | 'keep'
  | 'corridor_clean'
  | 'freeze_hide'
  | 'hide'
  | 'stage_only';

export interface ModeWorldPolicy {
  autoTraffic: boolean;
  backgroundMovers: BackgroundMoversPolicy;
  staticDecor: 'keep' | 'hide';
  destructibles: boolean;
  weatherParticles: boolean;
  treeTopple: boolean;
  carDent: boolean;
  fireAndDamage: boolean;
  playgroundTriggers: boolean;
  carWashTriggers: boolean;
  rescueDispatch: boolean;
}

export interface ModePlayerPolicy {
  manualControl: boolean;
  allowVehicleSwitch: boolean;
  allowTrailerHitch: boolean;
  weaponsEnabled: boolean;
}

export interface ModeAudioPolicy {
  engine: boolean;
  siren: boolean;
  vocalReaction: boolean;
  worldSfx: boolean;
  movementStep: boolean;
  eduQuiz: boolean;
  ambientWind: boolean;
  music: boolean;
  ui: boolean;
  allowTtsFallback: boolean;
}

export interface ModeCameraPolicy {
  director: 'manual' | 'auto_run' | 'battle_shorts' | 'spelling_auto' | 'edu_seek' | 'stage_auto';
  lockPreset: string | null;
  allowUserOrbit: boolean;
}

export interface ModeHudPolicy {
  showDriveHud: boolean;
  showBattleHud: boolean;
  showEduBanner: boolean;
  showSafeFrame9x16: boolean;
}

export interface ModeAdsPolicy {
  enabled: boolean;
  protectedMode: boolean;
  policyKey: string | null;
}

export interface ModeRecordingPolicy {
  autoStartStop: boolean;
  noTtsSafe: boolean;
  defaultAspect: '9:16' | '16:9';
}

export interface ModeAntiDuplicatePolicy {
  enabled: boolean;
  historyWindow: number;
  minDiversityDimensions: number;
}

export interface ModeProfile {
  id: ModeId;
  label: string;
  category: ModeCategory;
  world: ModeWorldPolicy;
  player: ModePlayerPolicy;
  audio: ModeAudioPolicy;
  camera: ModeCameraPolicy;
  hud: ModeHudPolicy;
  ads: ModeAdsPolicy;
  recording: ModeRecordingPolicy;
  antiDuplicate: ModeAntiDuplicatePolicy;
}

export interface ModeManifestDefaults {
  world: ModeWorldPolicy;
  player: ModePlayerPolicy;
  audio: ModeAudioPolicy;
  camera: ModeCameraPolicy;
  hud: ModeHudPolicy;
  ads: ModeAdsPolicy;
  recording: ModeRecordingPolicy;
  antiDuplicate: ModeAntiDuplicatePolicy;
}

export interface ModeManifestEntry {
  label: string;
  category: ModeCategory;
  world?: Partial<ModeWorldPolicy>;
  player?: Partial<ModePlayerPolicy>;
  audio?: Partial<ModeAudioPolicy>;
  camera?: Partial<ModeCameraPolicy>;
  hud?: Partial<ModeHudPolicy>;
  ads?: Partial<ModeAdsPolicy>;
  recording?: Partial<ModeRecordingPolicy>;
  antiDuplicate?: Partial<ModeAntiDuplicatePolicy>;
}

export interface ModeManifestFile {
  version: number;
  defaults: ModeManifestDefaults;
  modes: Record<ModeId, ModeManifestEntry>;
}

export const ALL_MODE_IDS: readonly ModeId[] = [
  'editor',
  'paused',
  'play_free',
  'play_auto_run',
  'battle',
  'edu_spelling',
  'edu_quiz',
  'edu_color_tunnel',
  'edu_counting_drop',
  'edu_rescue',
  'edu_guess_sound',
  'edu_traffic_light',
  'edu_math_race',
  'edu_compare_race',
  'edu_habitat_sort',
] as const;

const VALID_BACKGROUND_MOVERS: ReadonlySet<string> = new Set([
  'keep',
  'corridor_clean',
  'freeze_hide',
  'hide',
  'stage_only',
]);

const VALID_CATEGORIES: ReadonlySet<string> = new Set(['core', 'play', 'action', 'edu']);
const VALID_DIRECTORS: ReadonlySet<string> = new Set([
  'manual',
  'auto_run',
  'battle_shorts',
  'spelling_auto',
  'edu_seek',
  'stage_auto',
]);

const SECTION_KEYS: Record<keyof ModeManifestDefaults, readonly string[]> = {
  world: [
    'autoTraffic',
    'backgroundMovers',
    'staticDecor',
    'destructibles',
    'weatherParticles',
    'treeTopple',
    'carDent',
    'fireAndDamage',
    'playgroundTriggers',
    'carWashTriggers',
    'rescueDispatch',
  ],
  player: ['manualControl', 'allowVehicleSwitch', 'allowTrailerHitch', 'weaponsEnabled'],
  audio: [
    'engine',
    'siren',
    'vocalReaction',
    'worldSfx',
    'movementStep',
    'eduQuiz',
    'ambientWind',
    'music',
    'ui',
    'allowTtsFallback',
  ],
  camera: ['director', 'lockPreset', 'allowUserOrbit'],
  hud: ['showDriveHud', 'showBattleHud', 'showEduBanner', 'showSafeFrame9x16'],
  ads: ['enabled', 'protectedMode', 'policyKey'],
  recording: ['autoStartStop', 'noTtsSafe', 'defaultAspect'],
  antiDuplicate: ['enabled', 'historyWindow', 'minDiversityDimensions'],
};

const MANIFEST = rawManifest as unknown as ModeManifestFile;

/** Strict schema validator to catch typos or missing keys in modeManifests.json early. */
export function validateModeManifestFile(file: ModeManifestFile): string[] {
  const errors: string[] = [];
  if (!file || typeof file !== 'object') {
    return ['Manifest root must be an object'];
  }
  if (file.version !== 1) {
    errors.push(`Unsupported manifest version: ${String(file.version)}`);
  }
  if (!file.defaults || typeof file.defaults !== 'object') {
    errors.push('Missing manifest defaults object');
    return errors;
  }

  for (const [section, allowedKeys] of Object.entries(SECTION_KEYS)) {
    const secObj = (file.defaults as unknown as Record<string, Record<string, unknown>>)[section];
    if (!secObj || typeof secObj !== 'object') {
      errors.push(`Missing defaults.${section}`);
      continue;
    }
    for (const k of allowedKeys) {
      if (!(k in secObj)) {
        errors.push(`Missing defaults.${section}.${k}`);
      }
    }
    for (const k of Object.keys(secObj)) {
      if (!allowedKeys.includes(k)) {
        errors.push(`Unknown key defaults.${section}.${k}`);
      }
    }
  }

  if (!file.modes || typeof file.modes !== 'object') {
    errors.push('Missing manifest modes map');
    return errors;
  }

  const modeKeys = Object.keys(file.modes);
  for (const requiredId of ALL_MODE_IDS) {
    if (!(requiredId in file.modes)) {
      errors.push(`Missing required mode entry: ${requiredId}`);
    }
  }

  for (const mId of modeKeys) {
    const entry = (file.modes as Record<string, ModeManifestEntry>)[mId];
    if (!entry || typeof entry !== 'object') {
      errors.push(`Mode ${mId} must be an object`);
      continue;
    }
    if (!entry.label || typeof entry.label !== 'string') {
      errors.push(`Mode ${mId} missing valid label`);
    }
    if (!VALID_CATEGORIES.has(entry.category)) {
      errors.push(`Mode ${mId} invalid category: ${String(entry.category)}`);
    }
    for (const [section, allowedKeys] of Object.entries(SECTION_KEYS)) {
      const override = (entry as unknown as Record<string, Record<string, unknown> | undefined>)[section];
      if (!override) continue;
      for (const k of Object.keys(override)) {
        if (!allowedKeys.includes(k)) {
          errors.push(`Unknown key modes.${mId}.${section}.${k}`);
        }
      }
    }
    if (
      entry.world?.backgroundMovers &&
      !VALID_BACKGROUND_MOVERS.has(entry.world.backgroundMovers)
    ) {
      errors.push(`Mode ${mId} invalid backgroundMovers: ${entry.world.backgroundMovers}`);
    }
    if (entry.camera?.director && !VALID_DIRECTORS.has(entry.camera.director)) {
      errors.push(`Mode ${mId} invalid camera.director: ${entry.camera.director}`);
    }
  }

  return errors;
}

const LEGACY_TO_FOLDER_MODE_ID: Partial<Record<ModeId, string>> = {
  battle: 'battle_manual',
  edu_spelling: 'edu_spell',
  edu_color_tunnel: 'edu_colors',
};

const MODE_DEFAULTS = modeDefaultsJson as unknown as ModeManifestDefaults;
const PROFILE_CACHE = new Map<ModeId, ModeProfile>();

/** Resolves a ModeId against src/modes/<id>/manifest.json + defaults.json (Deny-by-Default deep merge). */
export function getModeProfile(modeId: ModeId, file: ModeManifestFile = MANIFEST): ModeProfile {
  const cached = file === MANIFEST ? PROFILE_CACHE.get(modeId) : undefined;
  if (cached) return cached;

  if (file === MANIFEST) {
    const folderId = LEGACY_TO_FOLDER_MODE_ID[modeId] ?? modeId;
    const folderEntry = MODE_FOLDER_MANIFESTS[folderId];
    if (folderEntry) {
      const cat: ModeCategory = folderEntry.category === 'challenge' ? 'action' : folderEntry.category;
      const profile: ModeProfile = {
        id: modeId,
        label: folderEntry.label,
        category: cat,
        world: { ...MODE_DEFAULTS.world, ...(folderEntry.world ?? {}) },
        player: { ...MODE_DEFAULTS.player, ...(folderEntry.player ?? {}) },
        audio: { ...MODE_DEFAULTS.audio, ...(folderEntry.audio ?? {}) },
        camera: { ...MODE_DEFAULTS.camera, ...(folderEntry.camera ?? {}) },
        hud: { ...MODE_DEFAULTS.hud, ...(folderEntry.hud ?? {}) },
        ads: { ...MODE_DEFAULTS.ads, ...(folderEntry.ads ?? {}) },
        recording: { ...MODE_DEFAULTS.recording, ...(folderEntry.recording ?? {}) },
        antiDuplicate: { ...MODE_DEFAULTS.antiDuplicate, ...(folderEntry.antiDuplicate ?? {}) },
      };
      PROFILE_CACHE.set(modeId, profile);
      return profile;
    }
  }

  const entry = file.modes[modeId] ?? file.modes.editor;
  const d = file.defaults;
  const profile: ModeProfile = {
    id: modeId,
    label: entry.label,
    category: entry.category,
    world: { ...d.world, ...(entry.world ?? {}) },
    player: { ...d.player, ...(entry.player ?? {}) },
    audio: { ...d.audio, ...(entry.audio ?? {}) },
    camera: { ...d.camera, ...(entry.camera ?? {}) },
    hud: { ...d.hud, ...(entry.hud ?? {}) },
    ads: { ...d.ads, ...(entry.ads ?? {}) },
    recording: { ...d.recording, ...(entry.recording ?? {}) },
    antiDuplicate: { ...d.antiDuplicate, ...(entry.antiDuplicate ?? {}) },
  };
  if (file === MANIFEST) {
    PROFILE_CACHE.set(modeId, profile);
  }
  return profile;
}

export function getModeManifestFile(): ModeManifestFile {
  return MANIFEST;
}

export interface ActiveModeResolverInput {
  mode: 'editor' | 'play';
  paused?: boolean;
  guessSoundActive?: boolean;
  trafficLightActive?: boolean;
  mathRaceActive?: boolean;
  compareRaceActive?: boolean;
  habitatSortActive?: boolean;
  spellingActive?: boolean;
  quizActive?: boolean;
  colorTunnelActive?: boolean;
  countingDropActive?: boolean;
  rescueActive?: boolean;
  battleActive?: boolean;
  runActive?: boolean;
}

/**
 * Exclusive Single-Active-Mode Resolver (STRICT 1-MODE-ONLY LOCK).
 *
 * Even if two React flags are momentarily true during a transition batch,
 * this deterministic priority order guarantees EXACTLY ONE active ModeId
 * owns world physics, visibility, camera, HUD, and audio sub-buses.
 */
export function resolveActiveModeId(input: ActiveModeResolverInput): ModeId {
  if (input.mode !== 'play') return 'editor';
  if (input.paused) return 'paused';
  if (input.guessSoundActive) return 'edu_guess_sound';
  if (input.trafficLightActive) return 'edu_traffic_light';
  if (input.mathRaceActive) return 'edu_math_race';
  if (input.compareRaceActive) return 'edu_compare_race';
  if (input.habitatSortActive) return 'edu_habitat_sort';
  if (input.spellingActive) return 'edu_spelling';
  if (input.colorTunnelActive) return 'edu_color_tunnel';
  if (input.quizActive) return 'edu_quiz';
  if (input.countingDropActive) return 'edu_counting_drop';
  if (input.rescueActive) return 'edu_rescue';
  if (input.battleActive) return 'battle';
  if (input.runActive) return 'play_auto_run';
  return 'play_free';
}

export function resolveActiveModeProfile(input: ActiveModeResolverInput): ModeProfile {
  return getModeProfile(resolveActiveModeId(input));
}

export function isModeAudioChannelAllowed(
  policy: ModeAudioPolicy,
  channel: AudioChannel,
): boolean {
  switch (channel) {
    case 'engine':
      return policy.engine;
    case 'siren':
      return policy.siren;
    case 'vocal_reaction':
      return policy.vocalReaction;
    case 'world_sfx':
      return policy.worldSfx;
    case 'movement_step':
      return policy.movementStep;
    case 'edu_quiz':
      return policy.eduQuiz;
    case 'music':
      return policy.music;
    case 'ui':
      return policy.ui;
  }
}

/** Maps a ModeProfile onto legacy AudioSandboxScope labels for backward-compatible diagnostics. */
export function modeProfileToAudioScope(profile: ModeProfile): AudioSandboxScope {
  if (profile.id === 'editor') return 'editor';
  if (profile.id === 'paused') return 'paused';
  if (profile.id === 'edu_guess_sound') return 'play_guess_sound';
  if (profile.category === 'edu') return 'play_edu_clean';
  if (profile.id === 'play_auto_run') return 'play_auto_run';
  return 'play_free';
}

/** Returns true when map background vehicles/characters/animals should be hidden & frozen. */
export function shouldHideBackgroundMovers(profile: ModeProfile): boolean {
  return (
    profile.world.backgroundMovers === 'hide' ||
    profile.world.backgroundMovers === 'freeze_hide' ||
    profile.world.backgroundMovers === 'stage_only'
  );
}

/** Returns true for world actor interactions classified as background movers. */
export function isBackgroundMoverInteraction(interaction: string | undefined): boolean {
  return (
    interaction === 'vehicle' ||
    interaction === 'trailer' ||
    interaction === 'aircraft' ||
    interaction === 'character' ||
    interaction === 'animal'
  );
}

export interface ModeCleanupPlan {
  changed: boolean;
  from: ModeId | null;
  to: ModeId;
  flushTransientAudio: boolean;
  clearTrafficAgents: boolean;
  clearRunDistances: boolean;
  clearQuizLatch: boolean;
  clearCrashMemory: boolean;
  restoreSandboxHidden: boolean;
  teardownSpellingScene: boolean;
  teardownGuessSoundStage: boolean;
  teardownRescueState: boolean;
  resetCameraRig: boolean;
}

/**
 * Computes the exact teardown & cache-wipe plan when switching between two modes.
 * Enforces Golden Rule #1B (Exclusive Mode Lock) & #5 (Enter/Exit Symmetry).
 */
export function computeModeTransitionCleanup(
  prevModeId: ModeId | null,
  nextModeId: ModeId,
): ModeCleanupPlan {
  if (prevModeId === nextModeId) {
    return {
      changed: false,
      from: prevModeId,
      to: nextModeId,
      flushTransientAudio: false,
      clearTrafficAgents: false,
      clearRunDistances: false,
      clearQuizLatch: false,
      clearCrashMemory: false,
      restoreSandboxHidden: false,
      teardownSpellingScene: false,
      teardownGuessSoundStage: false,
      teardownRescueState: false,
      resetCameraRig: false,
    };
  }
  const exitingStage =
    prevModeId === 'edu_guess_sound' ||
    prevModeId === 'edu_spelling' ||
    prevModeId === 'edu_traffic_light' ||
    prevModeId === 'edu_math_race' ||
    prevModeId === 'edu_compare_race' ||
    prevModeId === 'edu_habitat_sort';

  return {
    changed: true,
    from: prevModeId,
    to: nextModeId,
    flushTransientAudio: true,
    clearTrafficAgents: true,
    clearRunDistances: true,
    clearQuizLatch: true,
    clearCrashMemory: true,
    restoreSandboxHidden: true,
    teardownSpellingScene: prevModeId === 'edu_spelling' || nextModeId !== 'edu_spelling',
    teardownGuessSoundStage:
      prevModeId === 'edu_guess_sound' || nextModeId !== 'edu_guess_sound',
    teardownRescueState: prevModeId === 'edu_rescue' || nextModeId !== 'edu_rescue',
    resetCameraRig: exitingStage,
  };
}
