/**
 * Thin re-export barrel for `worldColliders` nano-modules (doc/goldenrules.md Bagian 0).
 */
export {
  NEON_PLANK_COLLIDER,
  testObbCirclePush,
  testObbProjectileHit,
  type ObbHitResult,
} from './worldColliders/obb.ts';

export {
  carveTerrainCrater,
  computeBorderTreeData,
  createWorldPropSmash,
  getBorderTreePose,
  stepWorldPropSmash,
  type BorderTreeData,
  type CraterResult,
  type WorldPropSmashState,
} from './worldColliders/propsAndTerrain.ts';
