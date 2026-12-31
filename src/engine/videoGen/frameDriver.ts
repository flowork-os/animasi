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
import { wrapDriverWithFactoryHook } from './hookWrapper.ts';

export type OfflineFrameDriver = OfflineModeDriver;

/**
 * Thin router dispatching all 20 Automatic modes offline at exact `plan.width x plan.height`.
 */
export function createOfflineFrameDriver(
  config: VideoGenConfig,
  plan: VideoGenPlan,
): OfflineFrameDriver {
  let inner: OfflineFrameDriver;
  switch (config.mode) {
    case 'shadow_quiz':
      inner = createShadowQuizOfflineDriver(config, plan); break;
    case 'guess_sound':
      inner = createGuessSoundOfflineDriver(config, plan); break;
    case 'colors':
      inner = createColorModeOfflineDriver(config, plan); break;
    case 'garage_match':
      inner = createGarageMatchOfflineDriver(config, plan); break;
    case 'convoy_order':
      inner = createConvoyOrderOfflineDriver(config, plan); break;
    case 'spell':
      inner = createSpellOfflineDriver(config, plan); break;
    case 'quiz':
      inner = createFindItQuizOfflineDriver(config, plan); break;
    case 'battle':
      inner = createBattleOfflineDriver(config, plan); break;
    case 'crash_race':
    case 'crash_edu_race':
      inner = createCrashRaceOfflineDriver(config, plan); break;
    case 'escape_run':
      inner = createEscapeRunOfflineDriver(config, plan); break;
    case 'tug_of_war':
      inner = createTugOfWarOfflineDriver(config, plan); break;
    case 'domino_chain':
      inner = createDominoChainOfflineDriver(config, plan); break;
    case 'squeeze_gate':
      inner = createSqueezeGateOfflineDriver(config, plan); break;
    case 'fragile_bridge':
      inner = createFragileBridgeOfflineDriver(config, plan); break;
    case 'rescue_team':
      inner = createRescueTeamOfflineDriver(config, plan); break;
    case 'az':
    case 'shapes':
    case 'custom_az':
    case 'track':
    default:
      inner = createTourOfflineDriver(config, plan); break;
  }
  return wrapDriverWithFactoryHook(inner, config, plan);
}
