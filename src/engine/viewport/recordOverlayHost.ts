import {
  GLOBAL_LANGUAGES,
  buildBirthdayBanner,
  type GlobalLangCode,
} from '../../sim/studioPro.ts';
import type { ShadowQuizHudSnapshot } from '../../sim/shadowQuiz/index.ts';
import type { GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';
import type { TourMomentHudSnapshot } from '../../sim/tourMoments/index.ts';
import type { CrashRaceHudSnapshot } from '../../sim/crashRace/index.ts';
import type { EscapeRunHudSnapshot } from '../../sim/escapeRun/index.ts';
import type { TugHudSnapshot } from '../../sim/tugOfWar/index.ts';
import type { DominoHudSnapshot } from '../../sim/dominoChain/index.ts';
import type { SqueezeGateHudSnapshot } from '../../sim/squeezeGate/index.ts';
import type { FragileBridgeHudSnapshot } from '../../sim/fragileBridge/index.ts';
import type { RescueTeamHudSnapshot } from '../../sim/rescueTeam/index.ts';
import { drawStudioOverlaysOnCanvas, type BattleCanvasHudData } from '../recordOverlays.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface RecordOverlayHostHandle {
  drawBrandingOverlay: (ctx2: CanvasRenderingContext2D, w: number, h: number) => void;
  drawAllRecordOverlays: (ctx2: CanvasRenderingContext2D, w: number, h: number) => void;
}

export function createRecordOverlayHost(
  getProps: () => SimulatorViewportProps,
  getLatestBattleHud: () => BattleCanvasHudData | null,
  getLatestGuessSoundHud?: () => GuessSoundHudSnapshot | null,
  getLatestShadowQuizHud?: () => ShadowQuizHudSnapshot | null,
  getLatestTourMomentHud?: () => TourMomentHudSnapshot | null,
  getLatestCrashRaceHud?: () => CrashRaceHudSnapshot | null,
  getLatestEscapeRunHud?: () => EscapeRunHudSnapshot | null,
  getLatestTugOfWarHud?: () => TugHudSnapshot | null,
  getLatestDominoChainHud?: () => DominoHudSnapshot | null,
  getLatestSqueezeGateHud?: () => SqueezeGateHudSnapshot | null,
  getLatestFragileBridgeHud?: () => FragileBridgeHudSnapshot | null,
  getLatestRescueTeamHud?: () => RescueTeamHudSnapshot | null,
): RecordOverlayHostHandle {
  let brandingLogoImg: HTMLImageElement | null = null;
  let brandingLogoSrc = '';

  const drawBrandingOverlay = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
    const br = getProps().brandingSettings;
    if (!br || !br.enabled) return;
    const targetSrc = br.logoDataUrl ?? '';
    if (targetSrc !== brandingLogoSrc) {
      brandingLogoSrc = targetSrc;
      if (targetSrc) {
        const img = new Image();
        img.src = targetSrc;
        brandingLogoImg = img;
      } else {
        brandingLogoImg = null;
      }
    }
    const isPortrait = h > w;
    const scale = Math.max(0.55, Math.min(2.0, (isPortrait ? w : h) / 1080));
    const pad = (isPortrait ? 32 : 26) * scale;
    const badgeH = (isPortrait ? 46 : 56) * scale;
    const text = (br.channelName || 'FLOW KIDS TV').toUpperCase();
    ctx2.save();
    ctx2.font = `800 ${Math.round((isPortrait ? 20 : 24) * scale)}px sans-serif`;
    const tw = ctx2.measureText(text).width;
    const logoW = brandingLogoImg && brandingLogoImg.complete ? (isPortrait ? 36 : 44) * scale : 0;
    const pillW = tw + logoW + 42 * scale;
    ctx2.fillStyle = 'rgba(13, 19, 28, 0.82)';
    ctx2.beginPath();
    ctx2.roundRect(pad, pad, pillW, badgeH, 12 * scale);
    ctx2.fill();
    ctx2.fillStyle = br.accentColor || '#f59e0b';
    ctx2.fillRect(pad, pad + 8 * scale, 6 * scale, badgeH - 16 * scale);
    if (brandingLogoImg && brandingLogoImg.complete && logoW > 0) {
      ctx2.drawImage(
        brandingLogoImg,
        pad + 14 * scale,
        pad + 6 * scale,
        badgeH - 12 * scale,
        badgeH - 12 * scale,
      );
    }
    ctx2.fillStyle = '#f8fafc';
    ctx2.textBaseline = 'middle';
    ctx2.fillText(text, pad + 22 * scale + logoW, pad + badgeH / 2 + 1);
    if (br.showCta && br.ctaText) {
      const cta = br.ctaText.toUpperCase();
      ctx2.font = `800 ${Math.round((isPortrait ? 18 : 22) * scale)}px sans-serif`;
      const cw = ctx2.measureText(cta).width + 32 * scale;
      const ctaX = w - pad - cw;
      const ctaY = isPortrait ? pad : h - pad - badgeH;
      ctx2.fillStyle = br.accentColor || '#f59e0b';
      ctx2.beginPath();
      ctx2.roundRect(ctaX, ctaY, cw, badgeH, 12 * scale);
      ctx2.fill();
      ctx2.fillStyle = '#0f172a';
      ctx2.textAlign = 'center';
      ctx2.fillText(cta, ctaX + cw / 2, ctaY + badgeH / 2 + 1);
    }
    ctx2.restore();
  };

  const drawAllRecordOverlays = (ctx2: CanvasRenderingContext2D, w: number, h: number) => {
    drawBrandingOverlay(ctx2, w, h);
    const curP = getProps();
    const lang: GlobalLangCode = curP.globalLang ?? (curP.spelling?.voiceLang === 'id' ? 'id' : 'en');
    const bSet = curP.birthdaySettings;
    const bannerText = bSet?.active ? buildBirthdayBanner(bSet, lang) : '';
    const finale = curP.birthdayFinale
      ? {
          name: curP.birthdayFinale.name,
          message: curP.birthdayFinale.message,
          wishLine: GLOBAL_LANGUAGES[lang].birthdayTemplate(curP.birthdayFinale.name),
        }
      : null;
    drawStudioOverlaysOnCanvas(ctx2, w, h, {
      isPortrait: h > w,
      spellingActive: Boolean(curP.spelling?.active),
      spellingHud: curP.spellingHud ?? null,
      birthdayActive: Boolean(bSet?.active),
      birthdayBannerText: bannerText,
      birthdayFinale: finale,
      driverCtaMsg: curP.driverCtaMsg ?? null,
      rescueSubtitle: curP.rescueModeActive ? curP.rescueSubtitle ?? null : null,
      eduPopup: curP.eduPopup ?? null,
      quizBanner: curP.quizBanner ?? null,
      garageMatchHud: curP.garageMatchPlan && curP.mode === 'play' ? curP.garageMatchHud ?? null : null,
      convoyOrderHud: curP.convoyOrderPlan && curP.mode === 'play' ? curP.convoyOrderHud ?? null : null,
      tourMomentHud: curP.tourMomentsPlan && curP.mode === 'play'
        ? (getLatestTourMomentHud?.() ?? curP.tourMomentHud ?? null)
        : null,
      shadowQuizHud: curP.shadowQuizPlan && curP.mode === 'play'
        ? (getLatestShadowQuizHud?.() ?? curP.shadowQuizHud ?? null)
        : null,
      guessSoundHud: curP.guessSoundPlan && curP.mode === 'play'
        ? (getLatestGuessSoundHud?.() ?? curP.guessSoundHud ?? null)
        : null,
      crashRaceHud: curP.crashRacePlan && curP.mode === 'play'
        ? (getLatestCrashRaceHud?.() ?? null)
        : null,
      escapeRunHud: curP.escapeRunPlan && curP.mode === 'play'
        ? (getLatestEscapeRunHud?.() ?? null)
        : null,
      tugOfWarHud: curP.tugOfWarPlan && curP.mode === 'play'
        ? (getLatestTugOfWarHud?.() ?? null)
        : null,
      dominoChainHud: curP.dominoChainPlan && curP.mode === 'play'
        ? (getLatestDominoChainHud?.() ?? null)
        : null,
      squeezeGateHud: curP.squeezeGatePlan && curP.mode === 'play'
        ? (getLatestSqueezeGateHud?.() ?? null)
        : null,
      fragileBridgeHud: curP.fragileBridgePlan && curP.mode === 'play'
        ? (getLatestFragileBridgeHud?.() ?? null)
        : null,
      rescueTeamHud: curP.rescueTeamPlan && curP.mode === 'play'
        ? (getLatestRescueTeamHud?.() ?? null)
        : null,
      battleHud:
        curP.battleSettings?.active && curP.battleSettings.showBattleHud !== false
          ? getLatestBattleHud()
          : null,
    });
  };

  return { drawBrandingOverlay, drawAllRecordOverlays };
}
