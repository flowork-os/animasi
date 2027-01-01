import * as THREE from 'three';
import { getMapAdSlotsFile, getMapLanesFile, getMapManifest } from '../../maps/loader.ts';
import { getKidsMapPlugin, getStandardMapPlugin } from '../../maps/registry.ts';
import { createTerrainForPreset } from '../../sim/physics/terrain.ts';
import type { MapPresetId, SceneObject, TerrainState } from '../../sim/types.ts';
import {
  generateMapSpotAnchors,
  pickNearbyWorldAdSlots,
  resolveMapSpotSelection,
  type RelativeAdSlot,
  type VClipAction,
  type VClipColorGrade,
  type VClipResolvedSpot,
  type VClipSpotAnchor,
  type VClipSpotFilter,
} from '../../sim/vclip/index.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { buildRealMapContent, type BuiltRealMapContent } from './realMapBuilder.ts';
import { updateRealMapMotion } from './realMapMotion.ts';

export interface VClipRealMapSpotOptions {
  seed?: number;
  slotIndex?: number;
  action?: VClipAction;
  spotFilter?: VClipSpotFilter;
  spotId?: string;
  spotOffset?: number;
}

export interface VClipRealMapHostHandle {
  group: THREE.Group;
  mount: (worldMapId: string, gradeId: VClipColorGrade, opts?: VClipRealMapSpotOptions) => {
    active: boolean;
    adSlots: RelativeAdSlot[];
    spot: VClipResolvedSpot | null;
  };
  clear: () => void;
  update: (timeSec: number, beatPulse01: number, scrollZ?: number) => void;
  setSkyVisible: (visible: boolean) => void;
  dispose: () => void;
}

interface ResolvedMapCache {
  terrain: TerrainState;
  objects: SceneObject[];
  groundTint: string;
  skyTop: string;
  skyHorizon: string;
  anchors: VClipSpotAnchor[];
}

/**
 * Thin lifecycle host mounting any of the 31 real maps (`src/maps/<id>/`) at a
 * deterministic multi-zone spot anchor with 8-compass rotation and 9–120m depth.
 */
export function createVClipRealMapHost(scene: THREE.Scene): VClipRealMapHostHandle {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  let activeKey = '';
  let built: BuiltRealMapContent | null = null;
  let cachedAdSlots: RelativeAdSlot[] = [];
  let cachedSpot: VClipResolvedSpot | null = null;
  const mapCache = new Map<string, ResolvedMapCache>();

  const clear = () => {
    if (built) {
      group.remove(built.group);
      disposeObject3D(built.group);
      built.skyTex.dispose();
      built.motion.laneTex?.dispose();
      built = null;
    }
    cachedAdSlots = [];
    cachedSpot = null;
    activeKey = '';
    group.visible = false;
  };

  const str = (v: unknown, fb: string): string => (typeof v === 'string' && v ? v : fb);

  const resolveMapData = (worldMapId: string): ResolvedMapCache | null => {
    const existing = mapCache.get(worldMapId);
    if (existing) return existing;

    const lanesFile = getMapLanesFile(worldMapId);
    const std = getStandardMapPlugin(worldMapId);
    let data: Omit<ResolvedMapCache, 'anchors'> | null = null;

    if (std) {
      const p = std.preset as unknown as Record<string, unknown>;
      data = {
        terrain: createTerrainForPreset(std.id as MapPresetId),
        objects: std.buildObjects(),
        groundTint: str(p.groundTint, '#4c6648'),
        skyTop: str(p.skyColor, '#3b5b8a'),
        skyHorizon: str(p.fogColor, '#9ab4cf'),
      };
    } else {
      const kids = getKidsMapPlugin(worldMapId);
      if (kids) {
        const kb = kids.buildScene((presetId) => createTerrainForPreset(presetId as MapPresetId));
        const v = kb.visual as unknown as Record<string, unknown>;
        data = {
          terrain: kb.terrain, objects: kb.objects,
          groundTint: str(kb.terrain.groundTint, '#4e6f4a'),
          skyTop: str(v.skyColor, '#3b6ca8'),
          skyHorizon: str(v.fogColor, '#b4d0e6'),
        };
      } else {
        const manifest = getMapManifest(worldMapId);
        if (manifest) {
          data = {
            terrain: createTerrainForPreset(manifest.terrainPreset as MapPresetId), objects: [],
            groundTint: '#4c6648', skyTop: '#3b5b8a', skyHorizon: '#9ab4cf',
          };
        }
      }
    }
    if (!data) return null;
    const entry: ResolvedMapCache = { ...data, anchors: generateMapSpotAnchors(data.terrain, data.objects, lanesFile, worldMapId) };
    mapCache.set(worldMapId, entry);
    return entry;
  };

  const mount = (worldMapId: string, gradeId: VClipColorGrade, opts: VClipRealMapSpotOptions = {}) => {
    const seed = (opts.seed ?? 202601) >>> 0;
    const slotIndex = opts.slotIndex ?? 0;
    const spotFilter = opts.spotFilter ?? 'auto';
    const spotId = opts.spotId ?? '';
    const spotOffset = opts.spotOffset ?? 0;
    const action = opts.action ?? 'walk_normal';
    const key = `${worldMapId}|${gradeId}|${seed}|${slotIndex}|${spotFilter}|${spotId}|${spotOffset}|${action}`;
    if (activeKey === key && built) {
      group.visible = true;
      return { active: true, adSlots: cachedAdSlots, spot: cachedSpot };
    }

    clear();
    const data = resolveMapData(worldMapId);
    if (!data) return { active: false, adSlots: [], spot: null };

    const resolvedSpot = resolveMapSpotSelection({
      mapId: worldMapId,
      anchors: data.anchors,
      seed,
      slotIndex,
      action,
      spotFilter,
      spotId: spotId || undefined,
      spotOffset,
    });

    activeKey = key;
    cachedSpot = resolvedSpot;
    const ox = resolvedSpot.spot.x + resolvedSpot.localOffsetX;
    const oz = resolvedSpot.spot.z + resolvedSpot.localOffsetZ;
    cachedAdSlots = pickNearbyWorldAdSlots(getMapAdSlotsFile(worldMapId), { x: ox, z: oz }, 110, 4);

    built = buildRealMapContent({
      worldMapId,
      terrain: data.terrain,
      objects: data.objects,
      groundTint: data.groundTint,
      skyTop: data.skyTop,
      skyHorizon: data.skyHorizon,
      gradeId,
      resolvedSpot,
      seed,
    });
    group.add(built.group);
    group.visible = true;
    return { active: true, adSlots: cachedAdSlots, spot: resolvedSpot };
  };

  const update = (timeSec: number, _beatPulse01: number, scrollZ = 0) => {
    if (!group.visible || !built) return;
    if (built.waterMesh) built.waterMesh.position.y = built.waterBaseY + Math.sin(timeSec * 1.4) * 0.025;
    for (const p of built.propsToBob) {
      p.obj.position.y = p.baseY + Math.sin(timeSec * 1.8 + p.phase) * 0.03;
    }
    updateRealMapMotion(built.motion, scrollZ);
  };

  const setSkyVisible = (visible: boolean) => { if (built) built.skyMesh.visible = visible; };
  return { group, mount, clear, update, setSkyVisible, dispose: () => { clear(); mapCache.clear(); scene.remove(group); } };
}
