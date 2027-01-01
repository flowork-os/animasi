import * as THREE from 'three';
import type { AdBillboardItem, AdBillboardsConfig } from '../../sim/adBillboards.ts';
import { computeProjectedCoverageRatio } from '../../sim/adProofOfPlay.ts';
import {
  computeGantryFootings,
  getRoadCenterX,
  getRoadHalfWidth,
  getRoadTangentAngle,
  getVClipDiegeticAdTint,
  pickVClipBannerForSession,
  resolveVClipEligibleCampaigns,
  type RoadCurveSpec,
  type VClipActiveFrameState,
  type VClipProjectConfig,
  type VideoBillboardPlan,
} from '../../sim/vclip/index.ts';
import { resolveAdMediaUrl } from '../../engine/adMediaStore.ts';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipAdVisibilitySample } from './index.ts';
import { renderDiegeticAdTexture, type RenderedAdTexture } from './textureBuilder.ts';

export interface GantryBillboardHost {
  setAdConfig: (cfg: AdBillboardsConfig) => void;
  update: (params: {
    visible: boolean;
    config: VClipProjectConfig;
    frame: VClipActiveFrameState;
    curve: RoadCurveSpec;
    plan: VideoBillboardPlan;
    camera: THREE.PerspectiveCamera;
  }) => { samples: VClipAdVisibilitySample[]; panelCenter: THREE.Vector3; panelYaw: number };
  getActiveLabel: () => { label: string; subtext: string; isFallback: boolean; isExclusive: boolean };
  dispose: () => void;
}

const _corner = new THREE.Vector3();
const _box = new THREE.Box3();
const PANEL_W = 5.4;
const PANEL_H = 2.43; // Exact 2.22:1 SSOT billboard aspect ratio

function computeNdcCoverage(mesh: THREE.Object3D, camera: THREE.PerspectiveCamera): number {
  if (!mesh.visible) return 0;
  _box.setFromObject(mesh);
  if (_box.isEmpty()) return 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, behind = 0;
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        _corner.set(ix ? _box.max.x : _box.min.x, iy ? _box.max.y : _box.min.y, iz ? _box.max.z : _box.min.z);
        _corner.project(camera);
        if (_corner.z > 1 || _corner.z < -1) behind++;
        minX = Math.min(minX, _corner.x); maxX = Math.max(maxX, _corner.x);
        minY = Math.min(minY, _corner.y); maxY = Math.max(maxY, _corner.y);
      }
    }
  }
  return computeProjectedCoverageRatio(minX, maxX, minY, maxY, behind >= 8, 1);
}

/**
 * Overhead gantry/portal billboard spanning dead-center over the curved asphalt road
 * while BOTH concrete-footed steel legs plant strictly outside the asphalt lane.
 */
export function createGantryBillboardHost(scene: THREE.Scene): GantryBillboardHost {
  let adConfig: AdBillboardsConfig = {
    enabled: true, pattern: 'wash_only', autoEduStrategic: true, doubleSided: true,
    respawnOnHit: false, respawnDelaySec: 10, seed: 2026, items: [],
  };
  let activeInfo = { label: 'ADVERTISE HERE', subtext: 'ads@floworkos.com', isFallback: true, isExclusive: false };
  const imageCache = new Map<string, HTMLImageElement | null>();
  const loadingMedia = new Set<string>();
  let textureVersion = 0;
  let rendered: RenderedAdTexture | null = null;
  let lastKey = '';

  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const steelMat = new THREE.MeshStandardMaterial({ color: '#1e2634', roughness: 0.36, metalness: 0.78 });
  const concreteMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92, metalness: 0.04 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.38, depthWrite: false });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fde68a', emissiveIntensity: 1.5 });

  // Twin side support towers (X positioned dynamically outside asphalt width)
  const makeLeg = () => {
    const leg = new THREE.Group();
    const footing = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.42, 0.92), concreteMat);
    footing.position.y = 0.21;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 6.3, 10), steelMat);
    pole.position.y = 3.25;
    const brace = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.2, 0.12), steelMat);
    brace.position.set(0, 2.5, -0.34);
    brace.rotation.x = 0.11;
    const sh = new THREE.Mesh(new THREE.CircleGeometry(0.85, 14), shadowMat);
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015;
    leg.add(footing, pole, brace, sh);
    return leg;
  };
  const leftLeg = makeLeg();
  const rightLeg = makeLeg();

  const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.36, 0.42), steelMat);
  const topTruss = new THREE.Mesh(new THREE.BoxGeometry(8.2, 0.18, 0.28), steelMat);
  const frameBack = new THREE.Mesh(new THREE.BoxGeometry(PANEL_W + 0.26, PANEL_H + 0.26, 0.24), steelMat);

  const faceMat = new THREE.MeshStandardMaterial({
    color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.72, roughness: 0.28, metalness: 0.06,
  });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, PANEL_H), faceMat);
  frontFace.position.z = 0.135;
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(PANEL_W, PANEL_H), faceMat);
  backFace.position.z = -0.135;
  backFace.rotation.y = Math.PI;

  const lampStrip = new THREE.Group();
  for (const lx of [-1.8, 0, 1.8]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), steelMat);
    arm.position.set(lx, 0, 0.38);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 0.12), lampMat);
    bulb.position.set(lx, -0.05, 0.62);
    lampStrip.add(arm, bulb);
  }

  root.add(leftLeg, rightLeg, crossBeam, topTruss, frameBack, frontFace, backFace, lampStrip);

  const ensureImage = (item: AdBillboardItem): HTMLImageElement | null => {
    if (item.kind !== 'image' || !item.mediaId) return null;
    if (imageCache.has(item.mediaId)) return imageCache.get(item.mediaId) ?? null;
    if (loadingMedia.has(item.mediaId)) return null;
    loadingMedia.add(item.mediaId);
    const id = item.mediaId;
    void resolveAdMediaUrl(id).then((url) => {
      if (!url) { imageCache.set(id, null); loadingMedia.delete(id); return; }
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => { imageCache.set(id, img); loadingMedia.delete(id); textureVersion += 1; };
      img.onerror = () => { imageCache.set(id, null); loadingMedia.delete(id); };
      img.src = url;
    });
    return null;
  };

  const panelCenter = new THREE.Vector3();

  const update: GantryBillboardHost['update'] = ({ visible, config, frame, curve, plan, camera }) => {
    const gz = plan.gantryZ;
    const roadCx = getRoadCenterX(curve, gz);
    const roadHw = getRoadHalfWidth(curve, gz);
    const roadYaw = getRoadTangentAngle(curve, gz);
    const footings = computeGantryFootings(roadCx, roadHw, plan.footingOutsetM);
    const centerY = plan.clearanceM + PANEL_H * 0.5;

    root.position.set(roadCx, 0, gz);
    root.rotation.y = roadYaw;

    const halfSpan = footings.spanWidthM * 0.5;
    leftLeg.position.set(-halfSpan, 0, 0);
    rightLeg.position.set(halfSpan, 0, 0);

    crossBeam.scale.x = (footings.spanWidthM + 0.5) / 8.2;
    crossBeam.position.set(0, plan.clearanceM + 0.16, -0.05);
    topTruss.scale.x = (footings.spanWidthM + 0.5) / 8.2;
    topTruss.position.set(0, plan.clearanceM + PANEL_H + 0.18, -0.05);

    frameBack.position.set(0, centerY, 0);
    frontFace.position.set(0, centerY, 0.135);
    backFace.position.set(0, centerY, -0.135);
    lampStrip.position.set(0, plan.clearanceM + PANEL_H + 0.24, 0);

    panelCenter.set(roadCx, centerY, gz);

    // Standing Rule #4 & Rule #6: keep ADVERTISE HERE fallback visible unless explicitly disabled
    const resolved = resolveVClipEligibleCampaigns(adConfig, config.sponsor);
    const sessionItem = pickVClipBannerForSession(resolved.items, frame.segment.index, config.director?.seed ?? 0);
    activeInfo = {
      label: sessionItem.text || 'ADVERTISE HERE',
      subtext: sessionItem.subtext || 'ads@floworkos.com',
      isFallback: resolved.isFallback,
      isExclusive: resolved.isExclusive,
    };

    const show = visible && config.sponsor?.enabled !== false;
    root.visible = show;
    if (!show) return { samples: [], panelCenter, panelYaw: roadYaw };

    const tint = getVClipDiegeticAdTint(frame.segment.colorGrade);
    const img = ensureImage(sessionItem);
    const key = `${sessionItem.id}|${sessionItem.text}|${sessionItem.subtext}|${sessionItem.bgColor}|${sessionItem.frameColor}|${sessionItem.mediaId ?? ''}|${frame.segment.colorGrade}|${textureVersion}`;
    if (lastKey !== key) {
      lastKey = key;
      rendered?.dispose();
      rendered = renderDiegeticAdTexture(sessionItem, tint, 1280, 576, img);
      faceMat.map = rendered.texture;
      faceMat.emissiveMap = rendered.texture;
      faceMat.needsUpdate = true;
    }
    faceMat.emissiveIntensity = Math.max(0.55, tint.emissiveIntensity + frame.beatPulse01 * 0.08);

    const cov = computeNdcCoverage(frontFace, camera);
    const samples: VClipAdVisibilitySample[] = cov > 0.015
      ? [{
          instanceId: 'vclip_gantry_billboard',
          campaignId: sessionItem.campaignId || sessionItem.id,
          label: sessionItem.text || 'ADVERTISE HERE',
          surfaceId: 'gantry_overhead',
          coverageRatio: cov,
        }]
      : [];
    return { samples, panelCenter, panelYaw: roadYaw };
  };

  return {
    setAdConfig: (cfg) => { adConfig = cfg; textureVersion += 1; },
    update,
    getActiveLabel: () => activeInfo,
    dispose: () => {
      rendered?.dispose();
      faceMat.dispose();
      disposeObject3D(root);
    },
  };
}
