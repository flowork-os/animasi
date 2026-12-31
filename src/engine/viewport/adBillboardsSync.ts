import type * as THREE from 'three';
import { createAdBillboardRig, type AdBillboardRig } from '../adBillboards3d.ts';
import {
  computeAdBillboardPlacements,
  type AdBillboardPlacement,
  type AdBillboardSmashState,
} from '../../sim/adBillboards.ts';
import {
  normalizeAdModeKey,
  resolveEffectiveAdVideoFormat,
  validateAdPlacements,
  type AdEffectiveVideoFormat,
  type AdModeKey,
} from '../../sim/adPlatform.ts';
import { getPreset } from '../../sim/catalog.ts';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { SpellingLayout } from '../../sim/spelling.ts';
import { buildEduStrategicContext } from './eduStrategicContext.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface AdBillboardEntry {
  rig: AdBillboardRig;
  placement: AdBillboardPlacement;
  smash: AdBillboardSmashState | null;
  wobbleTimer: number;
}

export interface AdBillboardsSyncDeps {
  adBillboardsGroup: THREE.Group;
  adBillboardEntries: Map<string, AdBillboardEntry>;
  getProps: () => SimulatorViewportProps;
}

export function clearAdBillboardEntries(
  adBillboardsGroup: THREE.Group,
  adBillboardEntries: Map<string, AdBillboardEntry>,
): void {
  adBillboardEntries.forEach((entry) => {
    adBillboardsGroup.remove(entry.rig.group);
    entry.rig.dispose();
  });
  adBillboardEntries.clear();
}

export function resetAdBillboardEntryPoses(
  adBillboardEntries: Map<string, AdBillboardEntry>,
): void {
  adBillboardEntries.forEach((entry) => {
    entry.smash = null;
    entry.wobbleTimer = 0;
    entry.rig.group.position.set(entry.placement.x, entry.placement.y, entry.placement.z);
    entry.rig.group.rotation.set(0, entry.placement.rotationY, 0);
    entry.rig.group.visible = true;
  });
}

export interface AdBillboardSyncResult {
  changed: boolean;
  sig: string;
  activeAdModeKey: AdModeKey;
  activeAdVideoFormat: AdEffectiveVideoFormat;
}

export function syncAdBillboardEntries(
  deps: AdBillboardsSyncDeps,
  state: {
    lastSig: string;
    activeAdModeKey: AdModeKey;
    activeAdVideoFormat: AdEffectiveVideoFormat;
  },
  force = false,
  activeSpellingLayout: SpellingLayout | null = null,
): AdBillboardSyncResult {
  const cur = deps.getProps();
  const cfg = cur.adBillboardsConfig;
  const effFormat = resolveEffectiveAdVideoFormat(cfg?.videoFormat, cur.recordAspect);
  const { ctx: eduCtx, sig: eduSig } = buildEduStrategicContext(cur, activeSpellingLayout);
  const garageMatchActive = Boolean(cur.garageMatchPlan && cur.mode === 'play');
  const convoyOrderActive = Boolean(cur.convoyOrderPlan && cur.mode === 'play');
  const crashRaceActive = Boolean(cur.crashRacePlan && cur.mode === 'play');
  const dominoChainActive = Boolean(cur.dominoChainPlan && cur.mode === 'play');
  const squeezeGateActive = Boolean(cur.squeezeGatePlan && cur.mode === 'play');
  const fragileBridgeActive = Boolean(cur.fragileBridgePlan && cur.mode === 'play');
  const rescueTeamActive = Boolean(cur.rescueTeamPlan && cur.mode === 'play');
  const sig = cfg
    ? `${cur.terrain.presetId}|${cur.terrain.size}|${cur.adBillboardsResetNonce ?? 0}|${effFormat}|gm:${garageMatchActive ? 1 : 0}|co:${convoyOrderActive ? 1 : 0}|cr:${crashRaceActive ? 1 : 0}|dc:${dominoChainActive ? 1 : 0}|sg:${squeezeGateActive ? 1 : 0}|fb:${fragileBridgeActive ? 1 : 0}|rt:${rescueTeamActive ? 1 : 0}|${eduSig}|${JSON.stringify(cfg)}`
    : 'none';
  if (!force && sig === state.lastSig) {
    return {
      changed: false,
      sig,
      activeAdModeKey: state.activeAdModeKey,
      activeAdVideoFormat: state.activeAdVideoFormat,
    };
  }
  clearAdBillboardEntries(deps.adBillboardsGroup, deps.adBillboardEntries);
  if (!cfg || !cfg.enabled || garageMatchActive || convoyOrderActive || crashRaceActive || dominoChainActive || squeezeGateActive || fragileBridgeActive || rescueTeamActive) {
    return {
      changed: true,
      sig,
      activeAdModeKey: state.activeAdModeKey,
      activeAdVideoFormat: state.activeAdVideoFormat,
    };
  }

  const effWater =
    cur.terrain.customMapWaterLevel !== undefined
      ? cur.terrain.customMapWaterLevel
      : getPreset(cur.terrain.presetId).waterLevel;
  const avoidPoints: Array<{ x: number; z: number; radius: number }> = [
    { x: 0, z: 0, radius: 18 },
  ];
  for (const o of cur.objects) {
    if (o.assetId === 'color_tunnel') {
      avoidPoints.push({ x: o.position.x, z: o.position.z, radius: 15 });
    } else if (
      o.assetId === 'letter_block' ||
      o.assetId === 'shape_block' ||
      o.assetId === 'number_block' ||
      o.assetId === 'color_garage'
    ) {
      avoidPoints.push({ x: o.position.x, z: o.position.z, radius: 8.5 });
    }
  }

  const placements = computeAdBillboardPlacements(
    cfg,
    cur.terrain.size,
    (px, pz) => {
      const gy = sampleTerrainHeight(cur.terrain, px, pz);
      return effWater !== null ? Math.max(effWater + 0.35, gy) : gy;
    },
    avoidPoints,
    eduCtx,
    effFormat,
  );
  const nextModeKey = normalizeAdModeKey(eduCtx.active ? eduCtx.modeTag : 'manual');
  const report = validateAdPlacements(
    placements,
    cur.terrain.size,
    eduCtx.brandingZones ?? [],
    nextModeKey,
    effFormat,
  );
  cur.onAdValidationReport?.(report);
  for (const pl of placements) {
    const rig = createAdBillboardRig(
      pl.item,
      cfg.doubleSided,
      pl.overhead === true,
      pl.placementKind ?? 'side',
      pl.decalW,
      pl.decalD,
    );
    rig.group.position.set(pl.x, pl.y, pl.z);
    rig.group.rotation.set(0, pl.rotationY, 0);
    deps.adBillboardsGroup.add(rig.group);
    deps.adBillboardEntries.set(pl.instanceId, { rig, placement: pl, smash: null, wobbleTimer: 0 });
  }
  return {
    changed: true,
    sig,
    activeAdModeKey: nextModeKey,
    activeAdVideoFormat: effFormat,
  };
}
