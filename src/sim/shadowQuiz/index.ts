export type {
  ShadowQuizTheme,
  ShadowQuizLang,
  ShadowQuizCategory,
  ShadowQuizCtaAction,
  ShadowQuizPhase,
  ShadowQuizSoundKind,
  ShadowQuizCandidate,
  ShadowQuizOption,
  ShadowQuizRound,
  ShadowQuizEpisodePlan,
  ShadowQuizConfig,
  ShadowQuizMachineState,
  ShadowQuizEvent,
  ShadowQuizTurntablePose,
  ShadowQuizDrivePose,
  ShadowQuizVec2,
  ShadowQuizHudSnapshot,
} from './types.ts';
export {
  SHADOW_QUIZ_POOL,
  filterCandidatesByTheme,
  formatCandidateLabel,
  formatCandidateHint,
  formatRevealPraise,
} from './catalog.ts';
export { buildShadowQuizEpisodePlan, type BuildPlanOptions } from './planner.ts';
export {
  SHADOW_QUIZ_TIMINGS,
  createShadowQuizMachine,
  startShadowQuizMachine,
  stopShadowQuizMachine,
  stepShadowQuizMachine,
  computeShadowQuizDrivePose,
  computeShadowQuizTurntablePose,
} from './machine.ts';
export { buildShadowQuizHudSnapshot } from './hud.ts';
