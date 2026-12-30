/**
 * Thin re-export barrel for `adBillboards` nano-modules (doc/goldenrules.md Bagian 0).
 * Keeps 100% backwards-compatible imports across the codebase while every
 * implementation file remains single-purpose and <= 250 lines.
 */
export type {
  AdBillboardCollider,
  AdBillboardInstance,
  AdBillboardItem,
  AdBillboardPlacement,
  AdBillboardSmashState,
  AdBillboardsConfig,
  AdFrameStyle,
  AdMediaFit,
  AdMediaKind,
  AdSpreadPattern,
  EduBrandingZone,
  EduOrderedTarget,
  EduStrategicContext,
  EduStrategicPoint,
  QuizBillboardSelection,
  WashStationTarget,
} from './adBillboards/types.ts';

export {
  AD_BILLBOARDS_STORAGE_KEY,
  AD_MEDIA_FORMAT_TIP,
  AD_STYLE_DIMS,
  DEFAULT_AD_BILLBOARDS_CONFIG,
  DEFAULT_BRANDING_EXCLUSION_RADIUS_M,
  DEFAULT_EMPTY_WASH_AD_EMAIL,
  DEFAULT_EMPTY_WASH_AD_ITEM,
  MAX_COPIES_PER_AD,
  MAX_EDU_RULE_BILLBOARDS,
  MAX_TOTAL_AD_BILLBOARDS,
  PSYCH_BASE_MIN_SPACING_M,
  PSYCH_EDU_BREATHING_MULT,
  PSYCH_HARD_FLOOR_SPACING_M,
  PSYCH_READ_TIME_SEC,
  PSYCH_RECOVERY_TIME_SEC,
  PSYCH_REF_SPEED_MS,
  QUIZ_MAX_BILLBOARDS,
  QUIZ_MIN_BILLBOARD_FLOOR_M,
  QUIZ_MIN_BILLBOARD_SPACING_M,
  QUIZ_MIN_TARGET_SPACING_M,
  QUIZ_TARGETS_PER_BILLBOARD,
} from './adBillboards/constants.ts';

export {
  createDefaultAdItem,
  createSeededRng,
  exportAdCampaignsJson,
  importAdCampaignsJson,
  normalizeAdBillboardsConfig,
  normalizeAdItem,
  normalizeHex,
  shouldProtectAdBillboard,
} from './adBillboards/normalize.ts';

export {
  computeMediaContainScale,
  computeMediaCoverUv,
  evaluateMediaFit,
  getAdBillboardCollider,
} from './adBillboards/mediaFit.ts';

export {
  computePsychMinBillboardSpacing,
  computeQuizMinBillboardSpacing,
  countTotalAdInstances,
  expandAdInstances,
  interleaveAdInstancesByItem,
  isInsideBrandingZone,
} from './adBillboards/pool.ts';

export {
  computeOverheadArchMetrics,
  computeShortsGateMetrics,
} from './adBillboards/placementHelpers.ts';

export {
  selectQuizBillboardTargets,
  sortQuizTargetsSpatially,
} from './adBillboards/quizSelection.ts';

export { computeEduStrategicPlacements } from './adBillboards/eduFallbackRoutes.ts';

export {
  computeCalibratedSlotPlacements,
  computeWashStationPlacements,
} from './adBillboards/washAndSlots.ts';

export { computeAdBillboardPlacements } from './adBillboards/scatterPlacement.ts';

export {
  createAdBillboardSmash,
  stepAdBillboardSmash,
} from './adBillboards/smashPhysics.ts';
