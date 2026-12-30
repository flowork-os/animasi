import type {
  EngineSoundClass,
  InteractionMode,
  ObjectCategory,
  Vec3,
} from './primitives.ts';

export interface Waypoint {
  x: number;
  y: number;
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
  skyHex?: string;
  spawn?: Vec3;
  defaultColor?: string;
  defaultScale?: number;
  forwardYawDeg?: number;
  maxSpeed?: number;
  color?: string;
  eduColorName?: string;
  eduLabelEn?: string;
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
  customKey?: string;
  customLibraryKey?: string;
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
  decalText?: string;
  eduLetter?: string;
  eduNumber?: number | string;
  eduShapeKind?: string;
  eduLabelEn?: string;
  eduLabelId?: string;
  eduColorName?: string;
  variantId?: string;
  weaponId?: string | null;
  weaponOverride?: string;
  vehicleRole?: 'civilian' | 'police' | 'fire' | 'ambulance' | 'racer' | 'enemy' | 'hero' | string;
  battleTeam?: 'hero' | 'enemy';
  isMainHero?: boolean;
  isMainVehicle?: boolean;
  isParked?: boolean;
  isExplosiveBarrel?: boolean;
  isBoss?: boolean;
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
  id?: string;
  key: string;
  name: string;
  filename?: string;
  fileName?: string;
  format: string;
  kind?: 'object' | 'map';
  category: ObjectCategory;
  interaction?: InteractionMode;
  sizeBytes?: number;
  createdAt?: number | string;
  manifest?: PluggableManifest;
  thumbnail?: string;
  thumbnailDataUrl?: string;
  animationCount: number;
  socketSummary: string[];
  color: string;
  eduLabelEn?: string;
  eduColorName?: string;
  defaultScale?: number;
  targetSize?: number;
  forwardYawDeg?: number;
  soundClass?: EngineSoundClass;
  halfExtents?: Vec3;
  mass?: number;
  maxSpeed?: number;
  waterLevel?: number | null;
  skyHex?: string;
  skyHorizon?: string;
  spawn?: Vec3 | { x: number; z: number };
  [key: string]: unknown;
}
