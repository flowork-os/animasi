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
  | 'edu_convoy_order'
  | 'edu_counting_drop'
  | 'edu_garage_match'
  | 'edu_guess_sound'
  | 'edu_habitat_sort'
  | 'edu_math_race'
  | 'edu_quiz'
  | 'edu_rescue'
  | 'edu_shadow_quiz'
  | 'edu_shapes'
  | 'edu_spell'
  | 'edu_traffic_light'
  | string;

export interface ModeWorldPolicy {
  autoTraffic: boolean;
  backgroundMovers: 'active' | 'freeze_hide' | 'keep' | 'corridor_clean' | 'hide';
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
