export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export type AppMode = 'editor' | 'play';

export type ObjectCategory =
  | 'kendaraan'
  | 'trailer'
  | 'pesawat'
  | 'bangunan'
  | 'alam'
  | 'jalan'
  | 'hewan'
  | 'karakter'
  | 'edukasi'
  | 'dekorasi'
  | 'koleksi';

export type InteractionMode =
  | 'static'
  | 'decor'
  | 'dynamic'
  | 'vehicle'
  | 'trailer'
  | 'aircraft'
  | 'character'
  | 'animal'
  | 'destructible'
  | 'surface';

export type DockTab = ObjectCategory | 'peta' | 'lanskap' | 'sketch' | 'simpan' | 'backup';

export type QualityLevel = 'low' | 'medium' | 'high';

export type TimeOfDay = 'siang' | 'sore' | 'senja' | 'malam';

export type CameraMode = 'follow' | 'chase' | 'orbit' | 'top' | 'hood' | 'cockpit' | 'cinematic' | 'free';

export type LightMode = 'off' | 'parking' | 'low' | 'high';

export type TurnSignal = 'none' | 'left' | 'right' | 'hazard';

export type EngineSoundClass = 'truck' | 'sedan' | 'tractor' | 'plane' | 'heli' | 'aircraft' | 'foot' | 'tank';

export type AudioPresetId = 'cinematic' | 'arcade' | 'kids' | 'quiet' | 'studio' | 'live' | 'fokus_ejaan' | 'musik_ceria' | 'balap_realistis';

export type BrushTool =
  | 'none'
  | 'raise'
  | 'lower'
  | 'flatten'
  | 'smooth'
  | 'paint'
  | 'road'
  | 'water'
  | 'noise';

export type PaintTexture = 'reset' | 'grass' | 'soil' | 'sand' | 'asphalt' | 'gravel' | 'snow' | 'mud';

export type EduLanguage = 'off' | 'id' | 'en' | 'bilingual';

export type RecordFormat = 'mp4' | 'webm';

export type RecordResolution = '720p' | '1080p' | '1440p' | '4k';

export type KidsPresetId =
  | 'tanjakan_bola'
  | 'kebun_traktor'
  | 'pantai_pesawat'
  | 'parade_warna'
  | string;

export type MapPresetId =
  | 'padang'
  | 'darat'
  | 'gunung'
  | 'gunung_berapi'
  | 'gurun_ngarai'
  | 'hutan_kunang'
  | 'kota_cyberpunk'
  | 'kota_mini'
  | 'kota_terbengkalai'
  | 'ladang'
  | 'laut'
  | 'lembah_sakura'
  | 'mega_ramp'
  | 'pelabuhan_kontainer'
  | 'pesisir'
  | 'salju'
  | 'sirkuit'
  | 'taman_dino'
  | 'teluk_aurora'
  | 'udara'
  | 'festival_lampion'
  | 'tanjakan_bola'
  | 'kebun_traktor'
  | 'pantai_pesawat'
  | 'parade_warna'
  | string;

export type SpellingCinematicShot =
  | 'auto'
  | 'orbit'
  | 'follow'
  | 'front'
  | 'top'
  | 'side'
  | 'side_sweep'
  | 'low'
  | 'low_hero'
  | 'high_arc'
  | 'hero'
  | 'flyby';

export interface Waypoint {
  x: number;
  y?: number;
  z: number;
  speed?: number;
}

export interface PluggableManifest {
  manifestType?: 'object' | 'map';
  version?: number;
  id?: string;
  name?: string;
  category?: ObjectCategory;
  interaction?: InteractionMode;
  targetSize?: number;
  waterLevel?: number | null;
  skyHorizon?: string;
  spawn?: Vec3;
  defaultColor?: string;
  defaultScale?: number;
  soundClass?: EngineSoundClass;
  defaultWeapon?: string | null;
  description?: string;
  tags?: string[];
  [key: string]: unknown;
}

export interface SceneObject {
  id: string;
  assetId: string;
  customModelId?: string;
  name: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  position: Vec3;
  rotationY: number;
  scale: number;
  color: string;
  halfExtents: Vec3;
  mass: number;
  maxSpeed: number;
  soundClass?: EngineSoundClass;
  visible?: boolean;
  locked?: boolean;
  waypoints?: Waypoint[];
  label?: string;
  shapeKind?: string;
  letter?: string;
  numberValue?: number;
  variantId?: string;
  weaponId?: string | null;
  vehicleRole?: 'civilian' | 'police' | 'fire' | 'ambulance' | 'racer' | 'enemy' | 'hero' | string;
  battleTeam?: 'hero' | 'enemy';
  isMainHero?: boolean;
  isMainVehicle?: boolean;
  isParked?: boolean;
  isExplosiveBarrel?: boolean;
  isBoss?: boolean;
  eduLabelEn?: string;
  eduLabelId?: string;
  eduColorName?: string;
  hp?: number;
  maxHp?: number;
  metadata?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface AssetCatalogItem {
  id: string;
  name: string;
  category: ObjectCategory;
  interaction: InteractionMode;
  defaultColor: string;
  defaultScale: number;
  halfExtents: Vec3;
  mass: number;
  maxSpeed: number;
  soundClass?: EngineSoundClass;
  defaultWeapon?: string | null;
  description?: string;
  tags?: string[];
  icon?: string;
  isCustom?: boolean;
  customModelId?: string;
  [key: string]: unknown;
}

export interface LibraryItemMeta {
  id: string;
  name: string;
  filename?: string;
  format?: string;
  kind?: 'object' | 'map';
  category: ObjectCategory;
  interaction?: InteractionMode;
  sizeBytes?: number;
  createdAt?: number;
  manifest?: PluggableManifest;
  thumbnailDataUrl?: string;
  socketSummary?: string;
  [key: string]: unknown;
}

export interface TerrainState {
  presetId: MapPresetId;
  size: number;
  res: number;
  heights: Float32Array;
  paint: Uint8Array;
  waterLevel: number | null;
  version: number;
  groundTint?: string;
  customMapKey?: string;
  customMapName?: string;
  customMapWaterLevel?: number | null;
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
  activeCategory: string;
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

export interface RecordedFrame {
  t: number;
  x: number;
  y: number;
  z: number;
  rotY: number;
  pitch?: number;
  roll?: number;
  speed?: number;
  horn?: boolean;
  lightMode?: LightMode;
  turnSignal?: TurnSignal;
}

export interface RecordedLayer {
  id: string;
  objectId: string;
  assetId?: string;
  name: string;
  color: string;
  frames: RecordedFrame[];
  durationSec: number;
  visible?: boolean;
  enabled?: boolean;
}

export interface VideoClip {
  id: string;
  name: string;
  url: string;
  blob?: Blob;
  mimeType: string;
  sizeBytes: number;
  durationSec: number;
  createdAt: number;
  aspect: '16:9' | '9:16';
  resolution?: RecordResolution;
  thumbnailUrl?: string;
  youtubeMeta?: unknown;
}

export interface MusicTrackItem {
  id: string;
  title: string;
  url: string;
  source: 'folder' | 'upload';
  artist?: string;
  durationSec?: number;
  sizeBytes?: number;
  mimeType?: string;
}

export interface SpellingSettings {
  active: boolean;
  rawInput: string;
  secondsPerLetter: number;
  celebrateSec: number;
  voiceLang: EduLanguage;
  wordIndex: number;
  tourMode?: 'spell' | 'az' | 'shapes' | 'colors' | 'numbers' | string;
  tourActorId?: string;
  cinematicShot?: SpellingCinematicShot;
  [key: string]: unknown;
}

export interface WordPlaylist {
  id: string;
  name: string;
  words: string[];
  rawInput: string;
  createdAt?: number;
  builtIn?: boolean;
}

export interface QuizState {
  active: boolean;
  score: number;
  streak: number;
  targetObjectId: string | null;
  targetKind: 'letter' | 'number' | 'shape' | 'animal' | 'color' | null;
  promptEn: string;
  promptId: string;
  targetLabel: string;
  targetColor: string;
  lastResult: 'correct' | 'wrong' | null;
}

export interface LiveStudioSettings {
  active: boolean;
  aspect: '16:9' | '9:16';
  autoCamera: boolean;
  camIntervalSec: number;
  autoDayNight: boolean;
  dayCycleMin: number;
  autoResetDestructibles: boolean;
  resetIntervalSec: number;
  autoSceneRotation: boolean;
  sceneIntervalMin: number;
  eduLanguage: EduLanguage;
  brandWatermark: string;
  showTitleBanner: string;
  visualTheme: string;
  antiStuck: boolean;
  [key: string]: unknown;
}
