import * as THREE from 'three';
import type { AdBillboardItem, AdBillboardsConfig } from '../../sim/adBillboards.ts';
import { computeProjectedCoverageRatio } from '../../sim/adProofOfPlay.ts';
import { getVClipDiegeticAdTint, getVClipSetpieceMeta, resolveVClipEligibleCampaigns, type VClipActiveFrameState, type VClipColorGrade, type VClipProjectConfig, type VClipSetpieceId } from '../../sim/vclip/index.ts';
import { resolveAdMediaUrl } from '../../engine/adMediaStore.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { renderDiegeticAdTexture, type RenderedAdTexture } from './textureBuilder.ts';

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
  ) => VClipAdVisibilitySample[];
  getActiveLabel: () => { label: string; subtext: string; isFallback: boolean; isExclusive: boolean };
  dispose: () => void;
}

interface AdSurfaceSlot {
  surfaceId: string;
  mesh: THREE.Mesh;
  mat: THREE.MeshStandardMaterial;
  widthPx: number;
  heightPx: number;
  itemIdx: number;
  rendered: RenderedAdTexture | null;
  lastKey: string;
}

const _corner = new THREE.Vector3();
const _box = new THREE.Box3();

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
 * Mounts realistic diegetic ad surfaces onto the VClip MV stage:
 * - Bus stop illuminated lightbox
 * - Sidewalk cafe/kiosk screen
 * - City building LED facade
 * - Vehicle door sponsor decal
 */
export function createVClipDiegeticAdsHost(scene: THREE.Scene, busStop: THREE.Group): VClipDiegeticAdsHost {
  let adConfig: AdBillboardsConfig = {
    enabled: true, pattern: 'wash_only', autoEduStrategic: true, doubleSided: true,
    respawnOnHit: false, respawnDelaySec: 10, seed: 2026, items: [],
  };
  const imageCache = new Map<string, HTMLImageElement | null>();
  const loadingMedia = new Set<string>();
  let textureVersion = 0;
  let lastGrade: VClipColorGrade = 'sad_rain_blue';
  let activeInfo = { label: 'ADVERTISE HERE', subtext: 'ads@floworkos.com', isFallback: true, isExclusive: false };

  const makeSlot = (
    surfaceId: string, w: number, h: number, widthPx: number, heightPx: number, itemIdx: number, doubleSided = false,
  ): AdSurfaceSlot => {
    const mat = new THREE.MeshStandardMaterial({
      color: '#ffffff', emissive: '#ffffff', emissiveIntensity: 0.65, roughness: 0.25, metalness: 0.08,
      side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
    });
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
    mesh.name = `vclip_ad_${surfaceId}`;
    return { surfaceId, mesh, mat, widthPx, heightPx, itemIdx, rendered: null, lastKey: '' };
  };

  // 1. Bus stop lightbox (mounted inside bus stop front glass housing)
  const busSlot = makeSlot('bus_stop_lightbox', 0.88, 1.24, 384, 544, 0, true);
  busSlot.mesh.position.set(-1.05, 1.26, -0.52);
  busStop.add(busSlot.mesh);

  // 2. Sidewalk cafe / kiosk LED display (tucked slightly back near promenade)
  const kioskGroup = new THREE.Group();
  const kioskFrameMat = new THREE.MeshStandardMaterial({ color: '#1b212c', roughness: 0.36, metalness: 0.72 });
  const kioskBody = new THREE.Mesh(new THREE.BoxGeometry(2.35, 1.38, 0.14), kioskFrameMat);
  kioskBody.position.set(0, 1.95, 0);
  const kioskPole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.075, 1.3, 10), kioskFrameMat);
  kioskPole.position.set(0, 0.65, 0);
  const cafeSlot = makeSlot('cafe_screen', 2.2, 1.22, 512, 288, 1, false);
  cafeSlot.mesh.position.set(0, 1.95, 0.08);
  kioskGroup.add(kioskPole, kioskBody, cafeSlot.mesh);
  kioskGroup.position.set(5.4, 0.06, -0.5);
  kioskGroup.rotation.y = -Math.PI * 0.37;
  scene.add(kioskGroup);

  // 3. City building LED facade (background skyline right-side, clear of title card & bus stop)
  const facadeGroup = new THREE.Group();
  const facadeBack = new THREE.Mesh(new THREE.BoxGeometry(4.4, 2.35, 0.18), kioskFrameMat);
  const facadeSlot = makeSlot('city_led_facade', 4.18, 2.12, 512, 260, 0, false);
  facadeSlot.mesh.position.set(0, 0, 0.1);
  facadeGroup.add(facadeBack, facadeSlot.mesh);
  facadeGroup.position.set(10.6, 4.1, -4.6);
  facadeGroup.rotation.y = -Math.PI * 0.34;
  scene.add(facadeGroup);

  // 4. Vehicle side door sponsor decal (attaches smoothly to camera-facing -X side of active vehicle)
  const carDecalSlot = makeSlot('car_door_decal', 1.24, 0.4, 384, 128, 0, false);
  carDecalSlot.mesh.position.set(-0.94, 0.62, -0.05);
  carDecalSlot.mesh.rotation.y = -Math.PI * 0.5;

  const slots = [busSlot, cafeSlot, facadeSlot, carDecalSlot];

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

  const update = (
    config: VClipProjectConfig,
    frame: VClipActiveFrameState,
    camera: THREE.PerspectiveCamera,
    _busStop: THREE.Group,
    vehicleGroup: THREE.Group,
    doorAnchorX: number,
    doorAnchorY: number,
    isCar: boolean,
    setpieceId?: VClipSetpieceId,
  ): VClipAdVisibilitySample[] => {
    const resolved = resolveVClipEligibleCampaigns(adConfig, config.sponsor);
    const primary = resolved.primary;
    activeInfo = {
      label: primary.text || 'ADVERTISE HERE',
      subtext: primary.subtext || 'ads@floworkos.com',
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
      kioskPole.visible = false;
      kioskGroup.scale.setScalar(a.scale);
      kioskGroup.position.set(a.x, a.y - 1.95 * a.scale, a.z);
      kioskGroup.rotation.y = a.rotY;
    } else {
      kioskPole.visible = true;
      kioskGroup.scale.setScalar(1);
      kioskGroup.position.set(5.4, 0.06, -0.5);
      kioskGroup.rotation.y = -Math.PI * 0.37;
    }

    kioskGroup.visible = adsVisible && !isCar;
    facadeGroup.visible = adsVisible && !isCar && !inSetpiece;
    busSlot.mesh.visible = adsVisible && !isCar && !inSetpiece;
    carDecalSlot.mesh.visible = adsVisible && isCar && !inSetpiece;
    carDecalSlot.mesh.position.set(doorAnchorX, doorAnchorY, -0.05);
    if (carDecalSlot.mesh.parent !== vehicleGroup) vehicleGroup.add(carDecalSlot.mesh);

    const samples: VClipAdVisibilitySample[] = [];
    for (const slot of slots) {
      const item = resolved.items[slot.itemIdx % resolved.items.length] ?? primary;
      const img = ensureImage(item);
      const key = `${item.id}|${item.text}|${item.subtext}|${item.bgColor}|${item.frameColor}|${item.mediaId ?? ''}|${grade}|${textureVersion}`;
      if (slot.lastKey !== key) {
        slot.lastKey = key;
        slot.rendered?.dispose();
        slot.rendered = renderDiegeticAdTexture(item, tint, slot.widthPx, slot.heightPx, img);
        slot.mat.map = slot.rendered.texture;
        slot.mat.emissiveMap = slot.rendered.texture;
        slot.mat.needsUpdate = true;
      }
      slot.mat.emissiveIntensity = tint.emissiveIntensity + frame.beatPulse01 * 0.14;

      if (adsVisible && slot.mesh.visible) {
        const cov = computeMeshNdcCoverage(slot.mesh, camera);
        if (cov > 0.02) {
          samples.push({
            instanceId: `vclip_${slot.surfaceId}`,
            campaignId: item.campaignId || item.id,
            label: item.text || 'ADVERTISE HERE',
            surfaceId: slot.surfaceId,
            coverageRatio: cov,
          });
        }
      }
    }
    return samples;
  };

  return {
    setAdConfig: (cfg) => { adConfig = cfg; textureVersion += 1; },
    update,
    getActiveLabel: () => activeInfo,
    dispose: () => {
      slots.forEach((s) => { s.rendered?.dispose(); s.mesh.geometry.dispose(); s.mat.dispose(); });
      disposeObject3D(kioskGroup);
      disposeObject3D(facadeGroup);
      void lastGrade;
    },
  };
}
