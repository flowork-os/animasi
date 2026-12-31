import * as THREE from 'three';
import type {
  AppMode, AudioSettings, BrushSettings, CameraMode, HudTelemetry, LightMode, LiveStudioSettings,
  QualityLevel, RecordFormat, RecordResolution, RecordedLayer, RunSettings, SceneObject,
  SpellingSettings, TerrainState, TurnSignal, VideoClip, VisualSettings,
} from '../../sim/types.ts';
import type { SpellingHudState } from '../../components/SpellingPanel.tsx';
import type { BirthdaySettings, BrandingSettings, GlobalLangCode, SceneThemeEffect } from '../../sim/studioPro.ts';
import type { BattleHudState, BattleSettings } from '../../sim/battle.ts';
import type { ColorTunnelSettings, PaintTunnelSpec } from '../../sim/colorTunnel.ts';
import type { StudioAudioEngine } from '../audio.ts';
import type { GuessSoundEpisodePlan, GuessSoundHudSnapshot } from '../../sim/eduModes/guessSound.ts';
import type { ColorEpisodePlan, ColorModeHudSnapshot } from '../../sim/colorMode/index.ts';
import type { GarageMatchEpisodePlan, GarageMatchHudSnapshot } from '../../sim/garageMatch/index.ts';
import type { ConvoyOrderEpisodePlan, ConvoyOrderHudSnapshot } from '../../sim/convoyOrder/index.ts';
import type { TourMomentHudSnapshot, TourMomentsPlan } from '../../sim/tourMoments/index.ts';
import type { ShadowQuizEpisodePlan, ShadowQuizHudSnapshot } from '../../sim/shadowQuiz/index.ts';
import type { CrashRaceHudSnapshot, CrashRacePlan } from '../../sim/crashRace/index.ts';
import type { EscapeRunHudSnapshot, EscapeRunPlan } from '../../sim/escapeRun/index.ts';
import type { TugHudSnapshot, TugPlan } from '../../sim/tugOfWar/index.ts';
import type { DominoHudSnapshot, DominoPlan } from '../../sim/dominoChain/index.ts';
import type { SqueezeGateHudSnapshot, SqueezeGatePlan } from '../../sim/squeezeGate/index.ts';
import type { FragileBridgeHudSnapshot, FragileBridgePlan } from '../../sim/fragileBridge/index.ts';
import type { RescueTeamHudSnapshot, RescueTeamPlan } from '../../sim/rescueTeam/index.ts';
import type { EpisodeFormatPreset } from '../../sim/eduAutoDirector.ts';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import type { AdValidationReport } from '../../sim/adPlatform.ts';

export interface SimulatorViewportHandle {
  focusObject: (id: string) => boolean | void;
  resetCamera: () => void;
  captureThumbnail: () => string | undefined;
  captureHighResPng: (w?: number, h?: number) => string | undefined;
  renderPreviewThumbnail: (customModelKey: string) => string | undefined;
  snapAllObjectsToGround: () => void;
  resetDestructibles: () => void;
  resetRunVehicles: () => void;
  repairActiveVehicle: () => void;
  fireActiveWeapon: () => void;
  enterOrExitVehicle: () => void;
  switchActiveVehicle: (targetId: string) => void;
  toggleTrailerHitch: () => void;
  startVideoRecording: (
    aspect: '16:9' | '9:16',
    resolution?: RecordResolution,
    customName?: string,
    preferredFormat?: RecordFormat,
  ) => boolean;
  stopVideoRecording: () => void;
  startLayerRecording: () => void;
  stopLayerRecording: () => RecordedLayer | null;
  getObjectsLiveSnapshot: () => SceneObject[];
}

export interface SimulatorViewportProps {
  mode: AppMode;
  quality: QualityLevel;
  terrain: TerrainState;
  objects: SceneObject[];
  selectedId: string | null;
  visual: VisualSettings;
  audioSettings: AudioSettings;
  brush: BrushSettings;
  runSettings: RunSettings;
  cameraMode: CameraMode;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  hoverActive: boolean;
  hornPressed: boolean;
  touchInput: { throttle: number; steer: number; brake: boolean; ascend: number };
  recordedLayers: RecordedLayer[];
  audioEngine: StudioAudioEngine;
  liveSettings?: LiveStudioSettings;
  libraryVersion?: number;
  onSelectObject: (id: string | null) => void;
  onObjectTransform: (id: string, pos: { x: number; y: number; z: number }, rotY: number) => void;
  onAddWaypoint: (targetId: string, point: { x: number; y: number; z: number }) => void;
  onTerrainChange: (next: TerrainState) => void;
  onTelemetry: (t: HudTelemetry) => void;
  onVideoSaved: (clip: VideoClip) => void;
  onToast: (msg: string) => void;
  onFocusedObjectChange?: (obj: SceneObject | null) => void;
  onAutoStopRun?: () => void;
  onRequestTogglePlay?: () => void;
  onLightCycle?: () => void;
  onHoverToggle?: () => void;
  onLetterHit?: (letter: string, color: string) => void;
  onShapeHit?: (shapeLabel: string, color: string) => void;
  onNumberHit?: (num: number, color: string) => void;
  onAnimalHit?: (assetId: string) => void;
  onColorWash?: (objectId: string, newColorHex: string, phrase: string) => void;
  colorTunnelSettings?: ColorTunnelSettings;
  onPaintTunnelExit?: (actorId: string, spec: PaintTunnelSpec, phrase: string) => void;
  quizTargetId?: string | null;
  onQuizHit?: (objectId: string) => void;
  ecoMode?: boolean;
  spelling?: SpellingSettings;
  onSpellingHud?: (state: SpellingHudState | null) => void;
  onSpellingWordIndex?: (nextIndex: number) => void;
  globalLang?: GlobalLangCode;
  phonicsMode?: boolean;
  cartoonEyes?: boolean;
  countingDropActive?: boolean;
  rescueModeActive?: boolean;
  themeEffect?: SceneThemeEffect;
  birthdaySettings?: BirthdaySettings;
  brandingSettings?: BrandingSettings;
  adBillboardsConfig?: AdBillboardsConfig;
  adBillboardsResetNonce?: number;
  activeStudioSubMode?: string;
  adSurfaceMode?: 'battle' | 'track' | 'free' | 'manual';
  onAdValidationReport?: (report: AdValidationReport) => void;
  onGarageSort?: (colorKey: string, matched: boolean, phrase: string) => void;
  onCountingTick?: (count: number, word: string) => void;
  onPlaygroundEvent?: (kind: string, label: string, color: string) => void;
  onRescueActChange?: (actIndex: 0 | 1 | 2, subtitle: string) => void;
  onBirthdayFinale?: (word: string) => void;
  onDriverCta?: (line: string) => void;
  recordAspect?: '16:9' | '9:16';
  spellingHud?: SpellingHudState | null;
  birthdayFinale?: { name: string; message: string; seq: number } | null;
  driverCtaMsg?: string | null;
  rescueSubtitle?: string | null;
  eduPopup?: { tag: string; big: string; label: string; color: string } | null;
  quizBanner?: { prompt: string; targetLabel: string; targetColor: string; score: number } | null;
  battleSettings?: BattleSettings;
  onBattleHud?: (state: BattleHudState | null) => void;
  onHeroHitMarker?: (kind: 'hit' | 'kill') => void;
  onWaveCleared?: (waveNumber: number) => void;
  onAirDropPickup?: () => void;
  onBossSummonMinions?: (bossPos: { x: number; y: number; z: number }) => void;
  onHighlightEvent?: (
    kind: 'ko' | 'explosion' | 'boss_summon' | 'parry' | 'ramming',
    title: string,
    detail: string,
    timeSec: number,
  ) => void;
  guessSoundPlan?: GuessSoundEpisodePlan | null;
  guessSoundFormat?: EpisodeFormatPreset;
  guessSoundRunSeq?: number;
  guessSoundHud?: GuessSoundHudSnapshot | null;
  onGuessSoundHud?: (hud: GuessSoundHudSnapshot | null) => void;
  onGuessSoundLoopNext?: () => void;
  colorModePlan?: ColorEpisodePlan | null;
  colorModeRunSeq?: number;
  onColorModeHud?: (hud: ColorModeHudSnapshot | null) => void;
  onColorModeLoopNext?: () => void;
  garageMatchPlan?: GarageMatchEpisodePlan | null;
  garageMatchRunSeq?: number;
  garageMatchHud?: GarageMatchHudSnapshot | null;
  onGarageMatchHud?: (hud: GarageMatchHudSnapshot | null) => void;
  onGarageMatchLoopNext?: () => void;
  convoyOrderPlan?: ConvoyOrderEpisodePlan | null;
  convoyOrderRunSeq?: number;
  convoyOrderHud?: ConvoyOrderHudSnapshot | null;
  onConvoyOrderHud?: (hud: ConvoyOrderHudSnapshot | null) => void;
  onConvoyOrderLoopNext?: () => void;
  tourMomentsPlan?: TourMomentsPlan | null;
  tourMomentHud?: TourMomentHudSnapshot | null;
  onTourMomentHud?: (hud: TourMomentHudSnapshot | null) => void;
  shadowQuizPlan?: ShadowQuizEpisodePlan | null;
  shadowQuizRunSeq?: number;
  shadowQuizHud?: ShadowQuizHudSnapshot | null;
  onShadowQuizHud?: (hud: ShadowQuizHudSnapshot | null) => void;
  onShadowQuizLoopNext?: () => void;
  crashRacePlan?: CrashRacePlan | null;
  crashRaceRunSeq?: number;
  crashRacePaused?: boolean;
  crashRaceMuted?: boolean;
  onCrashRaceHud?: (hud: CrashRaceHudSnapshot | null) => void;
  onCrashRaceLoopNext?: () => void;
  escapeRunPlan?: EscapeRunPlan | null;
  escapeRunRunSeq?: number;
  escapeRunPaused?: boolean;
  escapeRunMuted?: boolean;
  onEscapeRunHud?: (hud: EscapeRunHudSnapshot | null) => void;
  onEscapeRunLoopNext?: () => void;
  tugOfWarPlan?: TugPlan | null;
  tugOfWarRunSeq?: number;
  tugOfWarPaused?: boolean;
  tugOfWarMuted?: boolean;
  onTugOfWarHud?: (hud: TugHudSnapshot | null) => void;
  onTugOfWarLoopNext?: () => void;
  dominoChainPlan?: DominoPlan | null;
  dominoChainRunSeq?: number;
  dominoChainPaused?: boolean;
  dominoChainMuted?: boolean;
  onDominoChainHud?: (hud: DominoHudSnapshot | null) => void;
  onDominoChainLoopNext?: () => void;
  squeezeGatePlan?: SqueezeGatePlan | null;
  squeezeGateRunSeq?: number;
  squeezeGatePaused?: boolean;
  squeezeGateMuted?: boolean;
  onSqueezeGateHud?: (hud: SqueezeGateHudSnapshot | null) => void;
  onSqueezeGateLoopNext?: () => void;
  fragileBridgePlan?: FragileBridgePlan | null;
  fragileBridgeRunSeq?: number;
  fragileBridgePaused?: boolean;
  fragileBridgeMuted?: boolean;
  onFragileBridgeHud?: (hud: FragileBridgeHudSnapshot | null) => void;
  onFragileBridgeLoopNext?: () => void;
  rescueTeamPlan?: RescueTeamPlan | null;
  rescueTeamRunSeq?: number;
  rescueTeamPaused?: boolean;
  rescueTeamMuted?: boolean;
  onRescueTeamHud?: (hud: RescueTeamHudSnapshot | null) => void;
  onRescueTeamLoopNext?: () => void;
}

export const PAINT_COLORS = [
  new THREE.Color('#6c9c52'),
  new THREE.Color('#5a8f46'),
  new THREE.Color('#8e6e48'),
  new THREE.Color('#d2b782'),
  new THREE.Color('#3b424c'),
  new THREE.Color('#8a8c88'),
];

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    if (dbg) {
      const str = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) ?? '');
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(str);
    }
  } catch {
    // ignore
  }
  return false;
}

export interface ParticleItem {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
}
