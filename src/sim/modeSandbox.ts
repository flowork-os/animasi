import defaultsJson from '../modes/defaults.json';

export type ModeCategory = 'core' | 'play' | 'action' | 'edu';

export type ModeId =
  | 'editor'
  | 'paused'
  | 'play_free'
  | 'play_auto_run'
  | 'battle_auto'
  | 'battle_manual'
  | 'challenge_convoy_escape'
  | 'challenge_elim_race'
  | 'challenge_melee_duel'
  | 'challenge_obstacle'
  | 'challenge_police_chase'
  | 'edu_az'
  | 'edu_birthday'
  | 'edu_colors'
  | 'edu_compare_race'
  | 'edu_counting_drop'
  | 'edu_guess_sound'
  | 'edu_habitat_sort'
  | 'edu_math_race'
  | 'edu_quiz'
  | 'edu_rescue'
  | 'edu_shapes'
  | 'edu_spell'
  | 'edu_traffic_light'
  | string;

export interface ModeWorldPolicy {
  autoTraffic: boolean;
  backgroundMovers: 'active' | 'freeze_hide' | 'keep';
  staticDecor: 'keep' | 'hide' | 'minimal';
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
  director: 'manual' | 'auto' | 'follow' | 'battle' | 'edu' | 'orbit' | string;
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
  defaultAspect: '16:9' | '9:16';
}

export interface ModeAntiDuplicatePolicy {
  enabled: boolean;
  historyWindow: number;
  minDiversityDimensions: number;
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

export interface ModeProfile {
  id: ModeId;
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

const BASE = defaultsJson as unknown as ModeManifestDefaults;

function makeProfile(id: ModeId, category: ModeCategory, patch: {
  world?: Partial<ModeWorldPolicy>;
  player?: Partial<ModePlayerPolicy>;
  audio?: Partial<ModeAudioPolicy>;
  camera?: Partial<ModeCameraPolicy>;
  hud?: Partial<ModeHudPolicy>;
  ads?: Partial<ModeAdsPolicy>;
  recording?: Partial<ModeRecordingPolicy>;
  antiDuplicate?: Partial<ModeAntiDuplicatePolicy>;
} = {}): ModeProfile {
  return {
    id,
    category,
    world: { ...BASE.world, ...patch.world },
    player: { ...BASE.player, ...patch.player },
    audio: { ...BASE.audio, ...patch.audio },
    camera: { ...BASE.camera, ...patch.camera },
    hud: { ...BASE.hud, ...patch.hud },
    ads: { ...BASE.ads, ...patch.ads },
    recording: { ...BASE.recording, ...patch.recording },
    antiDuplicate: { ...BASE.antiDuplicate, ...patch.antiDuplicate },
  };
}

export function getModeProfile(modeId: ModeId): ModeProfile {
  if (modeId === 'editor' || modeId === 'paused') {
    return makeProfile(modeId, 'core', {
      audio: { engine: false, siren: false, vocalReaction: false, worldSfx: false, movementStep: false, eduQuiz: false, ambientWind: false, music: true, ui: true, allowTtsFallback: false },
    });
  }
  if (modeId.startsWith('battle_') || modeId.startsWith('challenge_')) {
    return makeProfile(modeId, 'action', {
      world: { autoTraffic: modeId === 'challenge_police_chase', backgroundMovers: 'active', destructibles: true, weatherParticles: true, treeTopple: true, carDent: true, fireAndDamage: true, playgroundTriggers: true },
      player: { manualControl: modeId === 'battle_manual' || modeId.startsWith('challenge_'), weaponsEnabled: true, allowVehicleSwitch: true },
      audio: { engine: true, siren: true, vocalReaction: true, worldSfx: true, movementStep: true, eduQuiz: false, ambientWind: true, music: true, ui: true, allowTtsFallback: false },
      camera: { director: 'battle', allowUserOrbit: true },
      hud: { showBattleHud: true, showDriveHud: modeId === 'battle_manual' },
    });
  }
  if (modeId.startsWith('edu_')) {
    return makeProfile(modeId, 'edu', {
      world: { autoTraffic: false, backgroundMovers: modeId === 'edu_guess_sound' ? 'freeze_hide' : 'keep', carWashTriggers: modeId === 'edu_colors', rescueDispatch: modeId === 'edu_rescue', playgroundTriggers: true },
      player: { manualControl: false, weaponsEnabled: false },
      audio: { engine: modeId === 'edu_colors' || modeId === 'edu_spell' || modeId === 'edu_az', siren: modeId === 'edu_rescue', vocalReaction: false, worldSfx: true, movementStep: false, eduQuiz: true, ambientWind: false, music: true, ui: true, allowTtsFallback: true },
      camera: { director: 'edu', allowUserOrbit: false },
      hud: { showEduBanner: true },
    });
  }
  return makeProfile(modeId, 'play', {
    world: { autoTraffic: true, backgroundMovers: 'active', destructibles: true, weatherParticles: true, treeTopple: true, carDent: true, fireAndDamage: true, playgroundTriggers: true, carWashTriggers: true, rescueDispatch: true },
    player: { manualControl: modeId === 'play_free', allowVehicleSwitch: true, allowTrailerHitch: true, weaponsEnabled: true },
    audio: { engine: true, siren: true, vocalReaction: true, worldSfx: true, movementStep: true, eduQuiz: true, ambientWind: true, music: true, ui: true, allowTtsFallback: true },
    camera: { director: modeId === 'play_auto_run' ? 'auto' : 'follow', allowUserOrbit: true },
    hud: { showDriveHud: true },
  });
}

export function resolveActiveModeProfile(flags: {
  mode?: string;
  paused?: boolean;
  battleActive?: boolean;
  battleManual?: boolean;
  guessSoundActive?: boolean;
  spellingActive?: boolean;
  quizActive?: boolean;
  colorTunnelActive?: boolean;
  countingDropActive?: boolean;
  rescueActive?: boolean;
  runActive?: boolean;
  studioMainMode?: string;
  studioSubMode?: string;
}): ModeProfile {
  if (flags.paused) return getModeProfile('paused');
  if (flags.guessSoundActive) return getModeProfile('edu_guess_sound');
  if (flags.battleActive) return getModeProfile(flags.battleManual ? 'battle_manual' : 'battle_auto');
  if (flags.quizActive) return getModeProfile('edu_quiz');
  if (flags.colorTunnelActive) return getModeProfile('edu_colors');
  if (flags.countingDropActive) return getModeProfile('edu_counting_drop');
  if (flags.rescueActive) return getModeProfile('edu_rescue');
  if (flags.spellingActive) return getModeProfile('edu_spell');
  if (flags.runActive) return getModeProfile('play_auto_run');
  if (flags.mode === 'play') return getModeProfile('play_free');
  return getModeProfile('editor');
}

export function modeProfileToAudioScope(profile: ModeProfile): ModeAudioPolicy {
  return { ...profile.audio };
}

export function isModeAudioChannelAllowed(
  policy: ModeAudioPolicy | null | undefined,
  channel: keyof ModeAudioPolicy,
): boolean {
  if (!policy) return true;
  return Boolean(policy[channel]);
}

export function shouldHideBackgroundMovers(profile: ModeProfile | null | undefined): boolean {
  return profile?.world.backgroundMovers === 'freeze_hide';
}

export function isBackgroundMoverInteraction(interaction: string): boolean {
  return interaction === 'vehicle' || interaction === 'aircraft' || interaction === 'animal' || interaction === 'character' || interaction === 'trailer';
}

export function computeModeTransitionCleanup(fromMode: ModeId, toMode: ModeId): {
  flushAudio: boolean;
  clearProjectiles: boolean;
  resetOverlays: boolean;
  changed: boolean;
} {
  const changed = fromMode !== toMode;
  return {
    changed,
    flushAudio: changed,
    clearProjectiles: changed,
    resetOverlays: changed,
  };
}
