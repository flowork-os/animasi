export type ShadowQuizTheme = 'mixed' | 'vehicles' | 'animals' | 'characters';
export type ShadowQuizLang = 'id' | 'en' | 'bilingual';
export type ShadowQuizCategory = 'vehicle' | 'animal' | 'character';
export type ShadowQuizCtaAction = 'LIKE' | 'COMMENT' | 'SHARE';

export type ShadowQuizPhase =
  | 'INTRO'
  | 'SPIN_MYSTERY'
  | 'COUNTDOWN'
  | 'REVEAL'
  | 'CELEBRATE'
  | 'DONE';

export type ShadowQuizSoundKind = 'siren' | 'engine' | 'creature' | 'hero';

export interface ShadowQuizCandidate {
  assetId: string;
  category: ShadowQuizCategory;
  labelId: string;
  labelEn: string;
  hintId: string;
  hintEn: string;
  soundCue: string;
  soundKind: ShadowQuizSoundKind;
  sirenKind?: 'police_car' | 'fire_truck' | 'ambulance';
  accentColor: string;
}

export interface ShadowQuizOption {
  candidate: ShadowQuizCandidate;
  cta: ShadowQuizCtaAction;
  isWinner: boolean;
}

export interface ShadowQuizRound {
  index: number;
  winner: ShadowQuizCandidate;
  options: ShadowQuizOption[];
  correctOptionIndex: number;
}

export interface ShadowQuizEpisodePlan {
  seq: number;
  seed: number;
  theme: ShadowQuizTheme;
  lang: ShadowQuizLang;
  loop: boolean;
  rounds: ShadowQuizRound[];
}

export interface ShadowQuizConfig {
  theme: ShadowQuizTheme;
  lang: ShadowQuizLang;
  roundCount: number;
  loop: boolean;
}

export interface ShadowQuizMachineState {
  active: boolean;
  plan: ShadowQuizEpisodePlan | null;
  roundIndex: number;
  phase: ShadowQuizPhase;
  phaseElapsed: number;
  totalElapsed: number;
  lastCountdownTick: 0 | 1 | 2 | 3;
  revealTriggered: boolean;
  episodeCount: number;
}

export type ShadowQuizEvent =
  | { type: 'round_enter'; roundIndex: number; winner: ShadowQuizCandidate }
  | { type: 'countdown_tick'; value: 1 | 2 | 3; roundIndex: number }
  | { type: 'reveal'; roundIndex: number; winner: ShadowQuizCandidate; praiseText: string }
  | { type: 'celebrate'; roundIndex: number; winner: ShadowQuizCandidate }
  | { type: 'episode_done'; episodeCount: number };

export interface ShadowQuizTurntablePose {
  rotationY: number;
  bobY: number;
  scalePulse: number;
  isSilhouette: boolean;
  spotlightIntensity: number;
  revealFlash: number;
  stageTintMix: number;
}

export interface ShadowQuizHudSnapshot {
  active: boolean;
  phase: ShadowQuizPhase;
  round: number;
  total: number;
  lang: ShadowQuizLang;
  theme: ShadowQuizTheme;
  countdown: 0 | 1 | 2 | 3;
  revealed: boolean;
  promptText: string;
  answerLabel: string;
  praiseText: string;
  hintText: string;
  soundCue: string;
  accentColor: string;
  correctOptionIndex: number;
  options: Array<{
    assetId: string;
    label: string;
    cta: ShadowQuizCtaAction;
    isWinner: boolean;
  }>;
  progress01: number;
}
