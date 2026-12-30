import type { AdModeKey, AdPlacementKind, AdVideoFormat } from '../adPlatform.ts';
import type { MapAdSlotSpec } from '../../maps/types.ts';

export type AdMediaKind = 'text' | 'image' | 'video';
export type AdMediaFit = 'cover' | 'contain';
export type AdFrameStyle = 'billboard' | 'videotron' | 'totem';
export type AdSpreadPattern = 'wash_only' | 'random_all' | 'center_cluster' | 'ring';

export interface AdBillboardItem {
  id: string;
  /** Optional advertiser campaign ID used for Proof of Play grouping (defaults to `id`). */
  campaignId?: string;
  kind: AdMediaKind;
  /** Primary headline for text ads (or short label for image/video ads). */
  text: string;
  /** Optional subtitle for text ads. */
  subtext: string;
  textColor: string;
  bgColor: string;
  /** Key stored in IndexedDB (`flow_reklame_media_v1`) for image/video uploads. */
  mediaId?: string;
  mediaName?: string;
  mediaMime?: string;
  /** Original pixel dimensions detected on upload for smart fit hints. */
  mediaWidth?: number;
  mediaHeight?: number;
  /** How image/video fits the billboard frame (`cover` fills & crops, `contain` shows full frame). */
  fitMode?: AdMediaFit;
  style: AdFrameStyle;
  frameColor: string;
  scale: number;
  /** Number of physical copies of THIS single fixed ad scattered across the map. */
  copies: number;
  /** When true, campaign stays saved but does not render on any map. */
  paused?: boolean;
  /** Optional inclusive start date (`YYYY-MM-DD`). */
  startAt?: string;
  /** Optional inclusive end date (`YYYY-MM-DD`). */
  endAt?: string;
  /** Optional mode restriction (empty/undefined = eligible in ALL modes). */
  targetModes?: AdModeKey[];
  /** When true, billboard stays upright (gentle wobble only) instead of smashing flat. */
  protectedSlot?: boolean;
}

export interface AdBillboardsConfig {
  enabled: boolean;
  pattern: AdSpreadPattern;
  /** When true (default), automatically places billboards strategically alongside active education routes & targets. */
  autoEduStrategic: boolean;
  doubleSided: boolean;
  /** When false (default), smashed billboards stay fallen flat on the ground until reset/reload. */
  respawnOnHit: boolean;
  respawnDelaySec: number;
  /** When true (default), billboards stay upright & protected in all Education modes for commercial sponsor safety. */
  protectInEdu?: boolean;
  /** Video layout format: `'auto'` follows recorder aspect (`16:9` side vs `9:16` Shorts center gate + road decal). */
  videoFormat?: AdVideoFormat;
  /** When true (default), displays subtle YouTube Shorts UI danger-zone guides inside the 9:16 preview frame (never recorded). */
  showShortsSafeZone?: boolean;
  seed: number;
  /** Schema version so older saved configs migrate smoothly to wash_only default once. */
  modeVersion?: number;
  items: AdBillboardItem[];
}

export interface WashStationTarget {
  id: string;
  assetId: 'color_tunnel' | 'foam_car_wash';
  x: number;
  y: number;
  z: number;
  rotationY: number;
  scale: number;
}

export interface EduStrategicPoint {
  x: number;
  z: number;
}

export interface EduOrderedTarget {
  id?: string;
  x: number;
  z: number;
  label?: string;
  /** Optional travel heading (Three.js rotationY where local -Z is forward) at this target. */
  headingRotY?: number;
}

export interface EduBrandingZone {
  x: number;
  z: number;
  radius: number;
}

export interface EduStrategicContext {
  active: boolean;
  modeTag: string;
  /** Active vehicle/tour route waypoints (e.g., paint wash loop, A→Z tour, Shape tour, Spelling path). */
  routeWaypoints: EduStrategicPoint[];
  /** Key learning focal objects (letter/shape/number blocks, color wash booths, garages). */
  focalTargets: EduStrategicPoint[];
  /** Ordered targets used by exact per-mode rules (`spell`, `az`, `shapes`, `quiz`). */
  orderedTargets?: EduOrderedTarget[];
  /** Strict branding exclusion zones (`floworkos.com` & `FLOW KIDS TV`) where no ad billboard may appear. */
  brandingZones?: EduBrandingZone[];
  /** All wash station objects (`color_tunnel` & `foam_car_wash`) present on the map. */
  washStations?: WashStationTarget[];
  /** Non-edu gameplay surface mode (`battle`, `track`, `free`, `manual`) for calibrated precision ad placement. */
  surfaceMode?: 'battle' | 'track' | 'free' | 'manual';
  /** Calibrated per-map precision ad slots sourced from `src/maps/<id>/adSlots.json`. */
  mapAdSlots?: ReadonlyArray<MapAdSlotSpec>;
}

export interface AdBillboardInstance {
  /** Stable unique runtime key per physical billboard (`${item.id}__${copyIndex}`). */
  instanceId: string;
  copyIndex: number;
  item: AdBillboardItem;
}

export interface AdBillboardPlacement {
  instanceId: string;
  item: AdBillboardItem;
  x: number;
  y: number;
  z: number;
  rotationY: number;
  /** When true, the billboard straddles the learning object directly overhead with wide twin poles. */
  overhead?: boolean;
  /** World-space half-span between the outer gantry poles when `overhead` is true. */
  poleHalfSpan?: number;
  /** Physical 3D mount style (`side` for 16:9, `shorts_gate` / `road_decal` / `backdrop` for 9:16 Shorts). */
  placementKind?: AdPlacementKind;
  /** Optional world width/depth override for flat `road_decal` banners. */
  decalW?: number;
  decalD?: number;
}

export interface AdBillboardCollider {
  halfW: number;
  halfD: number;
  boardCenterY: number;
  boardW: number;
  boardH: number;
  maxY: number;
  thickness: number;
}

export interface AdBillboardSmashState {
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  /** Local pitch tilt in radians (0 = upright, ±π/2 = fallen flat). */
  tiltRad: number;
  tiltDir: 1 | -1;
  tiltVel: number;
  rollRad: number;
  rollVel: number;
  bounces: number;
  settled: boolean;
  respawnAt: number | null;
  homeX: number;
  homeY: number;
  homeZ: number;
  homeRotY: number;
  thickness: number;
}

export interface QuizBillboardSelection {
  spacedTargets: EduOrderedTarget[];
  billboardTargets: EduOrderedTarget[];
  billboardTargetIds: Set<string>;
}
