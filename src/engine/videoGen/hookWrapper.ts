import {
  buildFactoryEndCta,
  buildHookBannerForConfig,
  buildSimpleAudioCue,
  isVideoGenEndCtaActive,
  isVideoGenHookActive,
  type VideoGenConfig,
  type VideoGenPlan,
} from '../../sim/videoGen/index.ts';
import { drawEndCtaOverlay } from '../recordOverlays/engagementOverlay.ts';
import { drawVideoGenHookOverlay } from '../recordOverlays/hookBannerOverlay.ts';
import { createOverlayCanvas } from './actorHelper.ts';
import type { OfflineModeDriver } from './tourDriver.ts';

/**
 * Wraps any of the 20 Automatic offline drivers with CT-8 Content Factory polish:
 * - Dramatic 2-second opening climax hook (zoom punch-in + flash + Guess Prompt banner + impact SFX)
 * - Guaranteed closing Subscribe / Follow CTA overlay during the final 3.2 seconds.
 */
export function wrapDriverWithFactoryHook(
  inner: OfflineModeDriver,
  config: VideoGenConfig,
  plan: VideoGenPlan,
): OfflineModeDriver {
  if (!config.includeHook || plan.durationSec < 10) {
    return inner;
  }

  const isPortrait = config.aspect === '9:16';
  const { canvas: outCanvas, ctx } = createOverlayCanvas(plan.width, plan.height);
  const endCta = buildFactoryEndCta(config);
  const hookImpactCue = buildSimpleAudioCue('/weapons/tank_cannon/impact.mp3', 0.02, 990001, 'sfx');
  hookImpactCue.volume = 0.58;
  const hookCueList = [hookImpactCue];
  let injectedCue = false;

  const renderFrame = (frameIndex: number) => {
    inner.renderFrame(frameIndex);
    if (!injectedCue) {
      injectedCue = true;
      inner.audioCues.push(...hookCueList);
    }

    const tSec = frameIndex * plan.dt;
    const inHook = isVideoGenHookActive(tSec, config.includeHook, plan.durationSec);
    const inEndCta = isVideoGenEndCtaActive(tSec, config.includeHook, plan.durationSec);

    if (inHook) {
      const hookState = buildHookBannerForConfig(config, tSec, config.actorId && config.actorId !== 'random' ? config.actorId.replace(/_/g, ' ') : undefined);
      // Slight punch-in zoom crop (1.0 -> 1.14x -> 1.0) during the 2-second hook for high retention
      const zoom = 1.0 + Math.sin(hookState.progress01 * Math.PI) * 0.14;
      const dw = plan.width * zoom;
      const dh = plan.height * zoom;
      const dx = (plan.width - dw) * 0.5;
      const dy = (plan.height - dh) * 0.5;
      ctx.clearRect(0, 0, plan.width, plan.height);
      ctx.drawImage(inner.canvas, dx, dy, dw, dh);
      drawVideoGenHookOverlay(ctx, plan.width, plan.height, hookState, isPortrait);
      return;
    }

    ctx.clearRect(0, 0, plan.width, plan.height);
    ctx.drawImage(inner.canvas, 0, 0, plan.width, plan.height);
    if (inEndCta) {
      drawEndCtaOverlay(ctx, plan.width, plan.height, endCta, isPortrait);
    }
  };

  return {
    canvas: outCanvas,
    get audioCues() {
      return inner.audioCues;
    },
    get mapId() {
      return inner.mapId;
    },
    renderFrame,
    dispose: () => inner.dispose(),
  };
}
