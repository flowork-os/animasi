import * as THREE from 'three';
import type { AdBillboardItem, AdBillboardsConfig } from '../../sim/adBillboards.ts';
import { computeProjectedCoverageRatio } from '../../sim/adProofOfPlay.ts';
import {
  getVClipBannerSpec,
  getVClipDiegeticAdTint,
  getVClipSetpieceMeta,
  pickVClipBannerForSession,
  resolveVClipEligibleCampaigns,
  type VClipActiveFrameState,
  type VClipColorGrade,
  type VClipProjectConfig,
  type VClipSetpieceId,
} from '../../sim/vclip/index.ts';
import { resolveAdMediaUrl } from '../../engine/adMediaStore.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { renderDiegeticAdTexture, type RenderedAdTexture } from './textureBuilder.ts';
export { createGantryBillboardHost, type GantryBillboardHost } from './gantryBillboard.ts';

export interface VClipAdVisibilitySample {
  instanceId: string;
  campaignId: string;
  label: string;
  surfaceId: string;
  coverageRatio: number;
}

export interface VClipDiegeticAdsHost {
  setAdConfig: (cfg: AdBillboardsConfig) => void;
  update: (
    config: VClipProjectConfig,
    frame: VClipActiveFrameState,
    camera: THREE.PerspectiveCamera,
    busStop: THREE.Group,
    vehicleGroup: THREE.Group,
    doorAnchorX: number,
    doorAnchorY: number,
    isCar: boolean,
    setpieceId?: VClipSetpieceId,
    scrollZ?: number,
  ) => VClipAdVisibilitySample[];
  getActiveLabel: () => { label: string; subtext: string; isFallback: boolean; isExclusive: boolean };
  setVisible?: (visible: boolean) => void;
  dispose: () => void;
}

interface AdSurfaceSlot {
  surfaceId: string;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  rendered: RenderedAdTexture | null;
  lastKey: string;
}

const _corner = new THREE.Vector3();
const _box = new THREE.Box3();
const BANNER_CENTER_Y = 1.92;
const BANNER_BASE_WIDTH_M = 3.4;

function computeMeshNdcCoverage(mesh: THREE.Object3D, camera: THREE.PerspectiveCamera): number {
  if (!mesh.visible) return 0;
  let parent: THREE.Object3D | null = mesh.parent;
  while (parent) {
    if (!parent.visible) return 0;
    parent = parent.parent;
  }
  _box.setFromObject(mesh);
  if (_box.isEmpty()) return 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let behindCount = 0;
  for (let ix = 0; ix < 2; ix++) {
    for (let iy = 0; iy < 2; iy++) {
      for (let iz = 0; iz < 2; iz++) {
        _corner.set(ix ? _box.max.x : _box.min.x, iy ? _box.max.y : _box.min.y, iz ? _box.max.z : _box.min.z);
        _corner.project(camera);
        if (_corner.z > 1 || _corner.z < -1) behindCount += 1;
        minX = Math.min(minX, _corner.x); maxX = Math.max(maxX, _corner.x);
        minY = Math.min(minY, _corner.y); maxY = Math.max(maxY, _corner.y);
      }
    }
  }
  return computeProjectedCoverageRatio(minX, maxX, minY, maxY, behindCount >= 8, 1);
}

/**
 * Mounts strictly ONE active diegetic banner matching SSOT `AD_STYLE_DIMS`:
 * - `billboard`: 2.22:1 (`1280 × 576 px`, 3.4 × 1.53 m)
 * - `videotron`: 2.00:1 (`1280 × 640 px`, 3.4 × 1.70 m)
 * Rotates automatically per session (`frame.segment.index`).
 * Shown strictly on the single billboard frame — never stamped onto vehicles.
 */
export function createVClipDiegeticAdsHost(scene: THREE.Scene, _busStop: THREE.Group): VClipDiegeticAdsHost {
  let adConfig: AdBillboardsConfig = {
    enabled: true, pattern: 'wash_only', autoEduStrategic: true, doubleSided: true,
    respawnOnHit: false, respawnDelaySec: 10, seed: 2026, items: [],
  };
  const imageCache = new Map<string, HTMLImageElement | null>();
  const loadingMedia = new Set<string>();
  let textureVersion = 0;
  let lastGrade: VClipColorGrade = 'sad_rain_blue';
  let appliedStyle: 'billboard' | 'videotron' = 'billboard';
  let activeInfo = { label: 'ADVERTISE HERE', subtext: 'ads@floworkos.com', isFallback: true, isExclusive: false };

  const initSpec = getVClipBannerSpec('billboard', BANNER_BASE_WIDTH_M);

  const makeSlot = (surfaceId: string, w: number, h: number): AdSurfaceSlot => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.08,
      side: THREE.FrontSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.name = `vclip_ad_${surfaceId}`;
    return { surfaceId, mesh, mat, rendered: null, lastKey: '' };
  };

  // Single SSOT-ratio horizontal banner with twin slim support poles
  const bannerGroup = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1b212c', roughness: 0.36, metalness: 0.72 });
  const bannerBody = new THREE.Mesh(new THREE.BoxGeometry(initSpec.widthM + 0.14, initSpec.heightM + 0.14, 0.12), frameMat);
  bannerBody.position.set(0, BANNER_CENTER_Y, 0);
  const legGeo = new THREE.CylinderGeometry(0.045, 0.06, 1.48, 10);
  const legLeft = new THREE.Mesh(legGeo, frameMat);
  legLeft.position.set(-1.18, 0.74, -0.01);
  const legRight = new THREE.Mesh(legGeo, frameMat);
  legRight.position.set(1.18, 0.74, -0.01);
  const bannerSlot = makeSlot('wide_banner', initSpec.widthM, initSpec.heightM);
  bannerSlot.mesh.position.set(0, BANNER_CENTER_Y, 0.07);
  bannerGroup.add(legLeft, legRight, bannerBody, bannerSlot.mesh);
  bannerGroup.position.set(5.65, 0.06, -0.85);
  bannerGroup.rotation.y = -Math.PI * 0.37;
  scene.add(bannerGroup);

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

  const applyBannerGeometry = (spec: ReturnType<typeof getVClipBannerSpec>) => {
    if (appliedStyle === spec.effectiveStyle) return;
    appliedStyle = spec.effectiveStyle;
    bannerBody.geometry.dispose();
    bannerBody.geometry = new THREE.BoxGeometry(spec.widthM + 0.14, spec.heightM + 0.14, 0.12);
    bannerSlot.mesh.geometry.dispose();
    bannerSlot.mesh.geometry = new THREE.PlaneGeometry(spec.widthM, spec.heightM);
    bannerSlot.lastKey = '';
  };

  const update = (
    config: VClipProjectConfig,
    frame: VClipActiveFrameState,
    camera: THREE.PerspectiveCamera,
    _busStopRef: THREE.Group,
    vehicleGroup: THREE.Group,
    doorAnchorX: number,
    doorAnchorY: number,
    isCar: boolean,
    setpieceId?: VClipSetpieceId,
    scrollZ = 0,
  ): VClipAdVisibilitySample[] => {
    const resolved = resolveVClipEligibleCampaigns(adConfig, config.sponsor);
    const sessionItem = pickVClipBannerForSession(resolved.items, frame.segment.index, config.director?.seed ?? 0);
    const bannerSpec = getVClipBannerSpec(sessionItem.style, BANNER_BASE_WIDTH_M);
    applyBannerGeometry(bannerSpec);
    activeInfo = {
      label: sessionItem.text || 'ADVERTISE HERE',
      subtext: sessionItem.subtext || 'ads@floworkos.com',
      isFallback: resolved.isFallback,
      isExclusive: resolved.isExclusive,
    };

    const grade = frame.segment.colorGrade;
    lastGrade = grade;
    const tint = getVClipDiegeticAdTint(grade);
    const adsVisible = config.sponsor?.enabled !== false;
    const spMeta = getVClipSetpieceMeta(setpieceId);
    const inSetpiece = spMeta.isInterior;

    if (inSetpiece) {
      const a = spMeta.adAnchor;
      legLeft.visible = false;
      legRight.visible = false;
      bannerGroup.scale.setScalar(a.scale);
      bannerGroup.position.set(a.x, a.y - BANNER_CENTER_Y * a.scale, a.z);
      bannerGroup.rotation.y = a.rotY;
    } else if (isCar) {
      legLeft.visible = legRight.visible = true; bannerGroup.scale.setScalar(1);
      bannerGroup.position.set(5.4, 0.06, scrollZ > 0 ? (((-5.2 - scrollZ + 38) % 76 + 76) % 76) - 38 : -5.2);
      bannerGroup.rotation.y = -Math.PI * 0.25;
    } else {
      legLeft.visible = legRight.visible = true; bannerGroup.scale.setScalar(1);
      bannerGroup.position.set(5.65, 0.06, scrollZ > 0 ? (((-0.85 - scrollZ + 28) % 56 + 56) % 56) - 28 : -0.85);
      bannerGroup.rotation.y = -Math.PI * 0.37;
    }

    bannerGroup.visible = adsVisible;
    void vehicleGroup; void doorAnchorX; void doorAnchorY;

    const activeSlot = bannerSlot;
    const activeSpec = bannerSpec;
    const img = ensureImage(sessionItem);
    const key = `${activeSlot.surfaceId}|${activeSpec.effectiveStyle}|${sessionItem.id}|${sessionItem.text}|${sessionItem.subtext}|${sessionItem.bgColor}|${sessionItem.frameColor}|${sessionItem.mediaId ?? ''}|${grade}|${textureVersion}`;
    if (activeSlot.lastKey !== key) {
      activeSlot.lastKey = key;
      activeSlot.rendered?.dispose();
      activeSlot.rendered = renderDiegeticAdTexture(sessionItem, tint, activeSpec.widthPx, activeSpec.heightPx, img);
      activeSlot.mat.map = activeSlot.rendered.texture;
      activeSlot.mat.emissiveMap = activeSlot.rendered.texture;
      activeSlot.mat.needsUpdate = true;
    }
    activeSlot.mat.emissiveIntensity = tint.emissiveIntensity + frame.beatPulse01 * 0.06;

    if (!adsVisible || !activeSlot.mesh.visible) return [];
    const cov = computeMeshNdcCoverage(activeSlot.mesh, camera);
    if (cov <= 0.02) return [];
    return [{
      instanceId: `vclip_${activeSlot.surfaceId}`,
      campaignId: sessionItem.campaignId || sessionItem.id,
      label: sessionItem.text || 'ADVERTISE HERE',
      surfaceId: activeSlot.surfaceId,
      coverageRatio: cov,
    }];
  };

  return {
    setAdConfig: (cfg) => { adConfig = cfg; textureVersion += 1; },
    update,
    getActiveLabel: () => activeInfo,
    setVisible: (v: boolean) => { bannerGroup.visible = v; },
    dispose: () => {
      bannerSlot.rendered?.dispose();
      bannerSlot.mesh.geometry.dispose();
      bannerSlot.mat.dispose();
      disposeObject3D(bannerGroup);
      void lastGrade;
    },
  };
}
