import type { VideoGenConfig, VideoGenPlan } from '../../sim/videoGen/index.ts';
import { createBattleOfflineDriver } from './battleDriver.ts';
import { createColorModeOfflineDriver } from './colorModeDriver.ts';
import { createCrashRaceOfflineDriver } from './crashRaceDriver.ts';
import { createEscapeRunOfflineDriver } from './escapeRunDriver.ts';
import { createTugOfWarOfflineDriver } from './tugOfWarDriver.ts';
import { createDominoChainOfflineDriver } from './dominoChainDriver.ts';
import { createSqueezeGateOfflineDriver } from './squeezeGateDriver.ts';
import { createFragileBridgeOfflineDriver } from './fragileBridgeDriver.ts';
import { createRescueTeamOfflineDriver } from './rescueTeamDriver.ts';
import { createConvoyOrderOfflineDriver, createGarageMatchOfflineDriver } from './garageConvoyDrivers.ts';
import { createFindItQuizOfflineDriver } from './findItQuizDriver.ts';
import { createSpellOfflineDriver } from './spellDriver.ts';
import { createGuessSoundOfflineDriver, createShadowQuizOfflineDriver } from './stageQuizDrivers.ts';
import { createTourOfflineDriver, type OfflineModeDriver } from './tourDriver.ts';

export type OfflineFrameDriver = OfflineModeDriver;

/**
 * Thin router dispatching all 20 Automatic modes offline at exact `plan.width x plan.height`.
 */
export function createOfflineFrameDriver(
  config: VideoGenConfig,
  plan: VideoGenPlan,
): OfflineFrameDriver {
  switch (config.mode) {
    case 'shadow_quiz':
      return createShadowQuizOfflineDriver(config, plan);
    case 'guess_sound':
      return createGuessSoundOfflineDriver(config, plan);
    case 'colors':
      return createColorModeOfflineDriver(config, plan);
    case 'garage_match':
      return createGarageMatchOfflineDriver(config, plan);
    case 'convoy_order':
      return createConvoyOrderOfflineDriver(config, plan);
    case 'spell':
      return createSpellOfflineDriver(config, plan);
    case 'quiz':
      return createFindItQuizOfflineDriver(config, plan);
    case 'battle':
      return createBattleOfflineDriver(config, plan);
    case 'crash_race':
    case 'crash_edu_race':
      return createCrashRaceOfflineDriver(config, plan);
    case 'escape_run':
      return createEscapeRunOfflineDriver(config, plan);
    case 'tug_of_war':
      return createTugOfWarOfflineDriver(config, plan);
    case 'domino_chain':
      return createDominoChainOfflineDriver(config, plan);
    case 'squeeze_gate':
      return createSqueezeGateOfflineDriver(config, plan);
    case 'fragile_bridge':
      return createFragileBridgeOfflineDriver(config, plan);
    case 'rescue_team':
      return createRescueTeamOfflineDriver(config, plan);
    case 'az':
    case 'shapes':
    case 'custom_az':
    case 'track':
    default:
      return createTourOfflineDriver(config, plan);
  }
}
