import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import type {
  BattleEventBadge,
  BattleKillFeedEntry,
  BattleMinimapBlip,
  BattleWeaponHudInfo,
} from '../../sim/battleHud.ts';
import type { GarageMatchHudSnapshot } from '../../sim/garageMatch/index.ts';
import type { ConvoyOrderHudSnapshot } from '../../sim/convoyOrder/index.ts';
import type { TourMomentHudSnapshot } from '../../sim/tourMoments/index.ts';
import type { ShadowQuizHudSnapshot } from '../../sim/shadowQuiz/index.ts';
import type { GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';
import type { CrashRaceHudSnapshot } from '../../sim/crashRace/index.ts';
import type { EscapeRunHudSnapshot } from '../../sim/escapeRun/index.ts';
import type { TugHudSnapshot } from '../../sim/tugOfWar/index.ts';
import type { DominoHudSnapshot } from '../../sim/dominoChain/index.ts';
import type { SqueezeGateHudSnapshot } from '../../sim/squeezeGate/index.ts';
import type { FragileBridgeHudSnapshot } from '../../sim/fragileBridge/index.ts';
import type { RescueTeamHudSnapshot } from '../../sim/rescueTeam/index.ts';
import type { EndCtaText } from '../../sim/showEngagement.ts';
import type { FactoryHookOverlayState } from '../../sim/videoGen/seriesFactory.ts';

export interface BattleCanvasHudData {
  username: string;
  hpPct: number;
  ghostHpPct?: number;
  kills: number;
  wave: number;
  mode: string;
  enemiesLeft: number;
  compassDeg?: number;
  compassLabel?: string;
  zoneCode?: string;
  radarSweepDeg?: number;
  weaponHud?: BattleWeaponHudInfo | null;
  minimapBlips?: BattleMinimapBlip[];
  killFeed?: BattleKillFeedEntry[];
  streakLabel?: string | null;
  activeEventBadge?: BattleEventBadge | null;
  comboCount?: number;
  score?: number;
  scoreMult?: number;
  weaponLevel?: number;
  weaponTierLabel?: string;
  kothProgressPct?: number;
  kothStatus?: string;
  telegraphWarning?: boolean;
}

export interface RecordOverlayState {
  isPortrait: boolean;
  spellingActive: boolean;
  spellingHud: SpellingHudState | null;
  birthdayActive: boolean;
  birthdayBannerText: string;
  birthdayFinale: {
    name: string;
    message: string;
    wishLine: string;
  } | null;
  driverCtaMsg: string | null;
  rescueSubtitle: string | null;
  eduPopup: {
    tag: string;
    big: string;
    label: string;
    color: string;
  } | null;
  quizBanner: {
    prompt: string;
    targetLabel: string;
    targetColor: string;
    score: number;
  } | null;
  battleHud?: BattleCanvasHudData | null;
  garageMatchHud?: GarageMatchHudSnapshot | null;
  convoyOrderHud?: ConvoyOrderHudSnapshot | null;
  tourMomentHud?: TourMomentHudSnapshot | null;
  shadowQuizHud?: ShadowQuizHudSnapshot | null;
  guessSoundHud?: GuessSoundHudSnapshot | null;
  crashRaceHud?: CrashRaceHudSnapshot | null;
  escapeRunHud?: EscapeRunHudSnapshot | null;
  tugOfWarHud?: TugHudSnapshot | null;
  dominoChainHud?: DominoHudSnapshot | null;
  squeezeGateHud?: SqueezeGateHudSnapshot | null;
  fragileBridgeHud?: FragileBridgeHudSnapshot | null;
  rescueTeamHud?: RescueTeamHudSnapshot | null;
  factoryHook?: FactoryHookOverlayState | null;
  factoryEndCta?: EndCtaText | null;
}

export interface OverlayLayoutMetrics {
  scale: number;
  safePadX: number;
  contentMaxW: number;
  centerX: number;
  wordHudTopY: number;
  wordTileW: number;
  wordTileH: number;
  wordTileGap: number;
  birthdayBannerY: number;
  birthdayBannerMaxW: number;
  finaleCenterY: number;
  finaleCardW: number;
  ctaBottomY: number;
  ctaMaxW: number;
}
