/**
 * Thin orchestrator & re-export barrel for `recordOverlays` nano-modules (doc/goldenrules.md Bagian 0).
 * Keeps 100% backwards-compatible imports while every layer stays single-purpose and <= 200 lines.
 */
import { computeBattleGameHudLayout } from '../sim/battleHud.ts';
import { computeOverlayLayout } from './recordOverlays/layout.ts';
import { drawEduOverlays } from './recordOverlays/eduOverlays.ts';
import { drawGarageMatchOverlay } from './recordOverlays/garageMatchOverlay.ts';
import { drawConvoyOrderOverlay } from './recordOverlays/convoyOrderOverlay.ts';
import { drawTourMomentOverlay } from './recordOverlays/tourMomentOverlay.ts';
import { drawShadowQuizOverlay } from './recordOverlays/shadowQuizOverlay.ts';
import { drawGuessSoundOverlay } from './recordOverlays/guessSoundOverlay.ts';
import { drawFinaleAndCtaOverlays } from './recordOverlays/finaleAndCta.ts';
import { drawBattleTopAndCompass } from './recordOverlays/battleTopBar.ts';
import { drawBattleRadarMinimap } from './recordOverlays/battleRadar.ts';
import { drawBattleFeedAndWeapon } from './recordOverlays/battleFeedAndWeapon.ts';
import { drawCrashRaceOverlay } from './recordOverlays/crashRaceOverlay.ts';
import { drawEscapeRunOverlay } from './recordOverlays/escapeRunOverlay.ts';
import { drawTugOfWarOverlay } from './recordOverlays/tugOfWarOverlay.ts';
import { drawDominoChainOverlay } from './recordOverlays/dominoChainOverlay.ts';
import { drawSqueezeGateOverlay } from './recordOverlays/squeezeGateOverlay.ts';
import { drawFragileBridgeOverlay } from './recordOverlays/fragileBridgeOverlay.ts';
import { drawRescueTeamOverlay } from './recordOverlays/rescueTeamOverlay.ts';
import { drawVideoGenHookOverlay } from './recordOverlays/hookBannerOverlay.ts';
import { drawEndCtaOverlay } from './recordOverlays/engagementOverlay.ts';
import type { RecordOverlayState } from './recordOverlays/types.ts';

export type {
  BattleCanvasHudData,
  OverlayLayoutMetrics,
  RecordOverlayState,
} from './recordOverlays/types.ts';
export { computeOverlayLayout, wrapTextLines } from './recordOverlays/layout.ts';

/**
 * Draws all live studio UI overlays directly onto the recording canvas so recorded
 * YT Shorts (9:16) and 16:9 videos match the live preview pixel-for-pixel.
 */
export function drawStudioOverlaysOnCanvas(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  state: RecordOverlayState,
): void {
  const letterCount = state.spellingHud?.word.length ?? 0;
  const hasSpelling = Boolean(state.spellingActive && state.spellingHud);
  const m = computeOverlayLayout(w, h, hasSpelling, letterCount);

  drawEduOverlays(ctx, state, m, hasSpelling);
  if (state.garageMatchHud) {
    drawGarageMatchOverlay(ctx, w, h, state.garageMatchHud, m, state.isPortrait);
  }
  if (state.convoyOrderHud) {
    drawConvoyOrderOverlay(ctx, w, h, state.convoyOrderHud, m, state.isPortrait);
  }
  if (state.tourMomentHud) {
    drawTourMomentOverlay(ctx, w, h, state.tourMomentHud, m, state.isPortrait);
  }
  if (state.shadowQuizHud) {
    drawShadowQuizOverlay(ctx, w, h, state.shadowQuizHud, m, state.isPortrait);
  }
  if (state.guessSoundHud) {
    drawGuessSoundOverlay(ctx, w, h, state.guessSoundHud, m, state.isPortrait);
  }
  drawFinaleAndCtaOverlays(ctx, state, m);

  if (state.battleHud) {
    const g = computeBattleGameHudLayout(w, h);
    ctx.save();
    drawBattleTopAndCompass(ctx, w, h, state.battleHud, g);
    drawBattleRadarMinimap(ctx, state.battleHud, g);
    drawBattleFeedAndWeapon(ctx, w, state.battleHud, g);
    ctx.restore();
  }
  if (state.crashRaceHud) {
    drawCrashRaceOverlay(ctx, w, h, state.crashRaceHud, state.isPortrait);
  }
  if (state.escapeRunHud) {
    drawEscapeRunOverlay(ctx, w, h, state.escapeRunHud, state.isPortrait);
  }
  if (state.tugOfWarHud) {
    drawTugOfWarOverlay(ctx, w, h, state.tugOfWarHud, state.isPortrait);
  }
  if (state.dominoChainHud) {
    drawDominoChainOverlay(ctx, w, h, state.dominoChainHud, state.isPortrait);
  }
  if (state.squeezeGateHud) {
    drawSqueezeGateOverlay(ctx, w, h, state.squeezeGateHud, state.isPortrait);
  }
  if (state.fragileBridgeHud) {
    drawFragileBridgeOverlay(ctx, w, h, state.fragileBridgeHud, state.isPortrait);
  }
  if (state.rescueTeamHud) {
    drawRescueTeamOverlay(ctx, w, h, state.rescueTeamHud, state.isPortrait);
  }
  if (state.factoryHook) {
    drawVideoGenHookOverlay(ctx, w, h, state.factoryHook, state.isPortrait);
  } else if (state.factoryEndCta) {
    drawEndCtaOverlay(ctx, w, h, state.factoryEndCta, state.isPortrait);
  }
}
