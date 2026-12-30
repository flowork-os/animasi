import type {
  AudioPresetId,
  BrushTool,
  EngineSoundClass,
  LightMode,
  MapPresetId,
  PaintTexture,
  TimeOfDay,
  TurnSignal,
  Vec3,
} from './primitives.ts';
import type { SceneObject } from './entities.ts';

export interface TerrainState {
  presetId: MapPresetId;
  size: number;
  res: number;
  heights: Float32Array | number[];
  paint: Uint8Array | number[];
  waterLevel: number | null;
  version: number;
  groundTint?: string;
  customMapKey?: string;
  customMapName?: string;
  customMapWaterLevel?: number | null;
  customMapSkyHex?: string;
}

export interface VisualSettings {
  timeOfDay: TimeOfDay;
  sunElevation: number;
  sunAzimuth: number;
  sunIntensity: number;
  exposure: number;
  fogDistance: number;
  skyTop?: string;
  skyHorizon?: string;
  fogColor?: string;
  groundTint?: string;
  waterTint?: string;
  clouds?: boolean;
  cloudDensity?: number;
  rain?: boolean;
  snow?: boolean;
  bloom?: boolean;
  shadows?: boolean;
  saturation?: number;
  contrast?: number;
  brightness?: number;
  vignette?: number;
  tiltShift?: boolean;
  autoDayNight?: boolean;
  [key: string]: unknown;
}

export interface AudioSettings {
  muted: boolean;
  masterVolume: number;
  engineVolume: number;
  sfxVolume: number;
  ambientVolume: number;
  musicVolume: number;
  engineClass: EngineSoundClass;
  autoDucking: boolean;
  showNowPlaying: boolean;
  shuffleMusic: boolean;
  loopMusic: boolean;
  crossfadeSec: number;
  autoPlayMusicOnRecord: boolean;
  safeRecordNoTts: boolean;
  presetId?: AudioPresetId;
  [key: string]: unknown;
}

export interface BrushSettings {
  tool: BrushTool;
  radius: number;
  strength: number;
  texture: PaintTexture;
}

export interface RunSettings {
  active: boolean;
  paused: boolean;
  drawingTrack: boolean;
  speed: number;
  loop: boolean;
  subtle: boolean;
  autoTraffic: boolean;
  crashSlowMo: boolean;
  recordLayer?: boolean;
  [key: string]: unknown;
}

export interface PanelVisibility {
  header: boolean;
  dock: boolean;
  inspector: boolean;
  hud: boolean;
  controls: boolean;
  runPanel: boolean;
}

export interface HudTelemetry {
  speedKmh: number;
  altitudeM: number;
  gear: string;
  headingDeg: number;
  activeObjectName: string;
  activeAssetId?: string;
  activeCategory: string;
  activeWeaponId?: string;
  activeWeaponName?: string;
  activeWeaponColor?: string;
  activeWeaponKey?: string;
  activeWeaponReadyPct?: number;
  isAircraft: boolean;
  isCharacter: boolean;
  isVehicle: boolean;
  canEnterVehicle: string | null;
  canExitVehicle: string | null;
  isRidingVehicle: boolean;
  canHitchTrailer: boolean;
  isHitched: boolean;
  hoverActive: boolean;
  lightMode: LightMode;
  turnSignal: TurnSignal;
  brokenCount: number;
  destructibleTotal: number;
  gateCount: number;
  damagePct: number;
  dirtPct?: number;
  playerPos: Vec3;
  playerRotY: number;
  fps: number;
}

export interface MapPreset {
  id: MapPresetId;
  name: string;
  description: string;
  terrainPreset?: string;
  size?: number;
  res?: number;
  terrainSize?: number;
  gridRes?: number;
  waterLevel: number | null;
  defaultTimeOfDay?: TimeOfDay;
  thumbnail?: string;
  accent?: string;
  groundTint?: string;
  tags?: string[];
  visual?: Partial<VisualSettings>;
  [key: string]: unknown;
}

export interface SavedMapSlot {
  id: string;
  name: string;
  savedAt: number;
  terrain: TerrainState;
  objects: SceneObject[];
  visual?: VisualSettings;
  runSpeed?: number;
  thumbnail?: string | null;
  objectCount?: number;
  data?: {
    name?: string;
    terrain: TerrainState;
    visual: VisualSettings;
    objects: SceneObject[];
    runSpeed: number;
  };
}
