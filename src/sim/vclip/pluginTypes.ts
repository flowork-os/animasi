export type VClipPluginCategory =
  | 'characters'
  | 'outfits'
  | 'hats'
  | 'shoes'
  | 'props'
  | 'vehicles'
  | 'actions'
  | 'stages'
  | 'weather'
  | 'cameras';

export interface VClipPluginBaseManifest {
  schemaVersion: 1;
  category: VClipPluginCategory;
  id: string;
  label: string;
  description?: string;
}

export interface VClipCharacterManifest extends VClipPluginBaseManifest {
  category: 'characters';
  gender: 'girl' | 'boy';
  heightScale: number;
}

export interface VClipOutfitManifest extends VClipPluginBaseManifest {
  category: 'outfits';
  defaultColor: string;
  defaultAccentColor: string;
  supportsGenders: readonly ('girl' | 'boy')[];
}

export interface VClipHatManifest extends VClipPluginBaseManifest {
  category: 'hats';
  defaultColor: string;
  hidesTopHair?: boolean;
}

export interface VClipShoeManifest extends VClipPluginBaseManifest {
  category: 'shoes';
  defaultColor: string;
  soleHeight: number;
}

export interface VClipPropManifest extends VClipPluginBaseManifest {
  category: 'props';
  socket: 'none' | 'handR' | 'spine' | 'head' | 'collar';
  defaultColor: string;
}

export interface VClipVehicleManifest extends VClipPluginBaseManifest {
  category: 'vehicles';
  defaultColor: string;
  lengthM: number;
  wheelRadiusM: number;
}

export type VClipSceneRole = 'anchor' | 'memory_solo' | 'memory_duo' | 'emotion_burst';
export type VClipIdealDur = 'short' | 'medium' | 'long';
export type VClipEmotionTag =
  | 'neutral'
  | 'happy'
  | 'sad'
  | 'angry'
  | 'fear'
  | 'surprise'
  | 'disgust'
  | 'love'
  | 'longing'
  | 'shy'
  | 'awe'
  | 'hopeful'
  | 'relieved'
  | 'proud'
  | 'grateful'
  | 'excited'
  | 'heartbroken'
  | 'disappointed'
  | 'lonely'
  | 'regretful'
  | 'empty'
  | 'nostalgic'
  | 'anxious'
  | 'jealous'
  | 'suspicious'
  | 'confused'
  | 'frustrated'
  | 'overwhelmed'
  | 'determined'
  | 'crying';

export interface VClipActionManifest extends VClipPluginBaseManifest {
  category: 'actions';
  usesVehicle?: boolean;
  isSitting?: boolean;
  isMoving?: boolean;
  moveSpeed?: number;
  duoOnly?: boolean;
  role?: VClipSceneRole;
  emotions?: readonly VClipEmotionTag[];
  energy?: 1 | 2 | 3 | 4 | 5;
  idealDur?: VClipIdealDur;
  maxPerSong?: number;
  allowedMaps?: readonly string[];
  setpiece?: string;
  followUp?: readonly string[];
}

export interface VClipStageManifest extends VClipPluginBaseManifest {
  category: 'stages';
  theme: 'city' | 'nature' | 'coastal' | 'snow' | 'night' | 'mountain';
  defaultSkyTop: string;
  defaultSkyMid: string;
  defaultGround: string;
  foliageColor?: string;
  hasCityTowers?: boolean;
  hasNatureTrees?: boolean;
  hasLanterns?: boolean;
  hasAurora?: boolean;
  hasWater?: boolean;
}

export interface VClipWeatherManifest extends VClipPluginBaseManifest {
  category: 'weather';
  particleKind: 'none' | 'rain' | 'points';
}

export interface VClipCameraManifest extends VClipPluginBaseManifest {
  category: 'cameras';
  vehicleCompatible: boolean;
}

export type VClipAnyPluginManifest =
  | VClipCharacterManifest
  | VClipOutfitManifest
  | VClipHatManifest
  | VClipShoeManifest
  | VClipPropManifest
  | VClipVehicleManifest
  | VClipActionManifest
  | VClipStageManifest
  | VClipWeatherManifest
  | VClipCameraManifest;

export interface VClipVec3 {
  x: number;
  y: number;
  z: number;
}

export interface VClipStageAnchors {
  actorOrigin: VClipVec3;
  actorSittingOrigin: VClipVec3;
  benchPosition: VClipVec3;
  busStopPosition: VClipVec3;
  vehicleOrigin: VClipVec3;
  lampPositionsX: number;
  lampBaseZ: readonly number[];
  groundY: number;
  sidewalkY: number;
}
