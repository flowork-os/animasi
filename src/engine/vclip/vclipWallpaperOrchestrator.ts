import * as THREE from 'three';
import type { AdBillboardsConfig } from '../../sim/adBillboards.ts';
import {
  buildRoadCurveForSlot,
  buildVideoBillboardPlan,
  getBillboardHeroShotForSlot,
  getColorGradeSpec,
  getRoadCenterX,
  getRoadHalfWidth,
  getRoadRelativeYaw,
  getRoadTangentAngle,
  pickFlatGroundProfileForSlot,
  resolveActiveWallpaper,
  shouldShowGantryInSlot,
  type VClipActiveFrameState,
  type VClipProjectConfig,
} from '../../sim/vclip/index.ts';
import { createGantryBillboardHost, type VClipAdVisibilitySample } from '../../vclip/ads/index.ts';
import { createWallpaperBandHost } from '../../vclip/skies/index.ts';
import { createCurvedRoadStage } from '../../vclip/stages/curvedRoadMesh.ts';
import { createShoulderPropsHost } from '../../vclip/stages/shoulderPropsHost.ts';
import { applyBillboardHeroCamera, enforceWallpaperHorizonFraming } from '../../vclip/cameras/wallpaperCamera.ts';

export interface WallpaperFirstStageHandle {
  updateStage: (params: {
    active: boolean;
    config: VClipProjectConfig;
    frame: VClipActiveFrameState;
    slotIndex: number;
    scrollZ: number;
    heroSpeedMps?: number;
    camera: THREE.PerspectiveCamera;
  }) => {
    curveCenterX: number;
    curveYaw: number;
    roadHalfWidth: number;
    heroBillboardShot: boolean;
    parallaxX: number;
    getCenterXAt: (z: number) => number;
    getYawAt: (z: number) => number;
  };
  applyCameraAndBackdrop: (params: {
    active: boolean;
    config: VClipProjectConfig;
    frame: VClipActiveFrameState;
    slotIndex: number;
    camera: THREE.PerspectiveCamera;
    focusPos: THREE.Vector3;
    isPortrait: boolean;
    hemiLight: THREE.HemisphereLight;
    fogHex: string;
    gradeSkyHex: string;
  }) => { wpActive: boolean; fogTintHex: string; adSamples: VClipAdVisibilitySample[] };
  setAdConfig: (cfg: AdBillboardsConfig) => void;
  getActiveSponsorInfo: () => { label: string; subtext: string; isFallback: boolean; isExclusive: boolean };
  dispose: () => void;
}

/**
 * Orchestrates all 7 permanent Fase 16 rules cleanly outside `vclipStage.ts`
 * so the host file remains slim and readable (<= 250 lines).
 */
export function createWallpaperFirstOrchestrator(scene: THREE.Scene): WallpaperFirstStageHandle {
  const curvedRoad = createCurvedRoadStage();
  const shoulderProps = createShoulderPropsHost(scene);
  const gantry = createGantryBillboardHost(scene);
  const wallpaperBand = createWallpaperBandHost(scene);
  scene.add(curvedRoad.group);

  let cachedPlanKey = '';
  let cachedPlan = buildVideoBillboardPlan(202601, 1);
  let lastCurve = buildRoadCurveForSlot(202601, 0);
  let lastParallaxX = 0;

  const ensurePlan = (seed: number, totalSlots: number) => {
    const key = `${seed >>> 0}|${totalSlots}`;
    if (cachedPlanKey !== key) {
      cachedPlanKey = key;
      cachedPlan = buildVideoBillboardPlan(seed >>> 0, Math.max(1, totalSlots));
    }
    return cachedPlan;
  };

  const updateStage: WallpaperFirstStageHandle['updateStage'] = ({ active, config, frame, slotIndex, scrollZ, heroSpeedMps = 0 }) => {
    curvedRoad.group.visible = active;
    if (!active) {
      shoulderProps.update(false, 0, 0, lastCurve, frame.timeSec, 0, 0);
      return {
        curveCenterX: 0, curveYaw: 0, roadHalfWidth: 3.2, heroBillboardShot: false, parallaxX: 0,
        getCenterXAt: () => 0, getYawAt: () => 0,
      };
    }
    const seed = config.director?.seed ?? 202601;
    const totalSlots = Math.max(1, config.segments.length);
    const plan = ensurePlan(seed, totalSlots);
    const isHeroShot = getBillboardHeroShotForSlot(plan, slotIndex) !== null;
    const curve = buildRoadCurveForSlot(seed, slotIndex, { forceStraight: false });
    lastCurve = curve;

    const gradeSpec = getColorGradeSpec(frame.segment.colorGrade);
    const ground = pickFlatGroundProfileForSlot(seed, slotIndex, frame.segment.colorGrade);
    curvedRoad.applySlot(curve, ground, gradeSpec.isNight, gradeSpec.fogHex);
    curvedRoad.updateScroll(scrollZ);
    shoulderProps.update(true, seed, slotIndex, curve, frame.timeSec, scrollZ, heroSpeedMps);

    const curveCenterX = getRoadCenterX(curve, 0);
    const curveYaw = getRoadTangentAngle(curve, 0);
    const roadHalfWidth = getRoadHalfWidth(curve, 0);
    const lookAheadYaw = getRoadRelativeYaw(curve, -16);
    lastParallaxX = Math.max(-0.9, Math.min(0.9, -lookAheadYaw * 1.4 + Math.sin(frame.timeSec * 0.14) * 0.18));
    return {
      curveCenterX,
      curveYaw,
      roadHalfWidth,
      heroBillboardShot: isHeroShot,
      parallaxX: lastParallaxX,
      getCenterXAt: (z: number) => getRoadCenterX(curve, z),
      getYawAt: (z: number) => getRoadTangentAngle(curve, z),
    };
  };

  const applyCameraAndBackdrop: WallpaperFirstStageHandle['applyCameraAndBackdrop'] = ({
    active, config, frame, slotIndex, camera, focusPos, isPortrait, hemiLight, fogHex, gradeSkyHex,
  }) => {
    if (!active) {
      gantry.update({ visible: false, config, frame, curve: lastCurve, plan: cachedPlan, camera });
      wallpaperBand.update({
        resolved: null, camera, fogHex, gradeSkyHex, seed: 0, slotIndex: 0, parallaxX: 0, timeSec: frame.timeSec,
      });
      return { wpActive: false, fogTintHex: fogHex, adSamples: [] };
    }

    const seed = config.director?.seed ?? 202601;
    const plan = ensurePlan(seed, Math.max(1, config.segments.length));
    const showGantry = shouldShowGantryInSlot(plan, slotIndex);
    const heroShot = getBillboardHeroShotForSlot(plan, slotIndex);

    const gantryRes = gantry.update({
      visible: showGantry,
      config,
      frame,
      curve: lastCurve,
      plan,
      camera,
    });

    if (heroShot && showGantry) {
      applyBillboardHeroCamera({
        camera,
        style: heroShot,
        panelCenter: gantryRes.panelCenter,
        panelYaw: gantryRes.panelYaw,
        segProgress01: frame.segmentProgress01,
        isPortrait,
        timeSec: frame.timeSec,
      });
    } else {
      enforceWallpaperHorizonFraming(camera, focusPos, isPortrait);
    }

    // Rule #1 hard guarantee: NEVER allow 'gradient' mode to wipe out image/video wallpapers.
    const wpRaw = config.director?.wallpaper;
    const wpSafeBase = (!wpRaw || wpRaw.mode === 'gradient' || wpRaw.mediaFilter === 'gradient')
      ? { ...(wpRaw ?? {}), mode: 'auto' as const, mediaFilter: 'all' as const }
      : wpRaw;
    const wpSettings = frame.segment.overrides?.wallpaperId
      ? { ...wpSafeBase, mode: 'file' as const, wallpaperId: frame.segment.overrides.wallpaperId }
      : wpSafeBase;
    const resolvedWp = resolveActiveWallpaper(wpSettings, seed, slotIndex);
    const wpState = wallpaperBand.update({
      resolved: resolvedWp,
      camera,
      fogHex,
      gradeSkyHex,
      seed,
      slotIndex,
      parallaxX: heroShot ? (frame.segmentProgress01 - 0.5) * 0.65 : lastParallaxX,
      timeSec: frame.timeSec,
    });
    if (wpState.active) hemiLight.color.set(wpState.tintHex);

    return { wpActive: wpState.active, fogTintHex: wpState.fogTintHex, adSamples: gantryRes.samples };
  };

  return {
    updateStage,
    applyCameraAndBackdrop,
    setAdConfig: (cfg) => gantry.setAdConfig(cfg),
    getActiveSponsorInfo: () => gantry.getActiveLabel(),
    dispose: () => {
      curvedRoad.dispose();
      shoulderProps.dispose();
      gantry.dispose();
      wallpaperBand.dispose();
      scene.remove(curvedRoad.group);
    },
  };
}
