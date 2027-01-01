import * as THREE from 'three';
import type { VClipColorGrade, VClipMapId } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors, VClipStageManifest } from '../../sim/vclip/pluginTypes.ts';
import { getColorGradeSpec } from '../../sim/vclip/presets.ts';
import { VCLIP_STAGES_PLUGINS } from '../registry.generated.ts';
import { PROMENADE_STAGE_ANCHORS } from './stageAnchors.ts';
import { computeUvScrollOffset } from '../../sim/vclip/motion.ts';
import { createAsphaltRoadTexture, createCurbBlockTexture, createSidewalkTileTexture } from './surfaceTextures.ts';

export interface VClipStageBackdropHandle {
  group: THREE.Group;
  anchors: VClipStageAnchors;
  applyMap: (mapId: VClipMapId, gradeId: VClipColorGrade) => void;
  updateScroll: (scrollZ: number, timeSec: number, beatPulse01: number) => void;
  setSkyVisible: (visible: boolean) => void;
  dispose: () => void;
}

function makeSkyTexture(topHex: string, midHex: string, bottomHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4; c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, topHex);
  grad.addColorStop(0.55, midHex);
  grad.addColorStop(1, bottomHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 4, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createVClipBackdrop(): VClipStageBackdropHandle {
  const group = new THREE.Group();
  const scrollGroup = new THREE.Group();
  group.add(scrollGroup);

  const skyGeo = new THREE.SphereGeometry(68, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);
  let activeSkyTex: THREE.CanvasTexture | null = null;

  const groundMat = new THREE.MeshStandardMaterial({ color: '#2b313d', roughness: 0.92, metalness: 0.05 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), groundMat);
  ground.rotation.x = -Math.PI / 2; ground.position.y = -0.02; ground.receiveShadow = true;
  group.add(ground);

  const roadTex = createAsphaltRoadTexture(false, 20);
  const roadMat = new THREE.MeshStandardMaterial({ map: roadTex, color: '#ffffff', roughness: 0.56, metalness: 0.12 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 120), roadMat);
  road.rotation.x = -Math.PI / 2; road.position.set(-2.9, 0.0, 0); road.receiveShadow = true;
  group.add(road);

  const sidewalkTex = createSidewalkTileTexture(false, 2, 30);
  const sidewalkMat = new THREE.MeshStandardMaterial({ map: sidewalkTex, color: '#ffffff', roughness: 0.85, metalness: 0.04 });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 120), sidewalkMat);
  sidewalk.position.set(2.6, 0.02, 0); sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curbTex = createCurbBlockTexture(false, 40);
  const curbMat = new THREE.MeshStandardMaterial({ map: curbTex, color: '#ffffff', roughness: 0.72, metalness: 0.06 });
  const curb = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 120), curbMat);
  curb.position.set(0.12, 0.03, 0);
  group.add(curb);

  const stripeMat = new THREE.MeshStandardMaterial({ color: '#d8dee9', roughness: 0.65 });
  const stripes: THREE.Mesh[] = [];
  const stripeGeo = new THREE.PlaneGeometry(0.14, 1.9);
  for (let i = 0; i < 18; i++) {
    const s = new THREE.Mesh(stripeGeo, stripeMat);
    s.rotation.x = -Math.PI / 2;
    s.position.set(-2.9, 0.015, -36 + i * 4.6);
    scrollGroup.add(s);
    stripes.push(s);
  }

  const cityGroup = new THREE.Group();
  const natureGroup = new THREE.Group();
  const lanternGroup = new THREE.Group();
  const auroraGroup = new THREE.Group();
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#2b5f7a', roughness: 0.12, metalness: 0.25, transparent: true, opacity: 0.78 });
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(50, 120), waterMat);
  waterMesh.rotation.x = -Math.PI / 2; waterMesh.position.set(-30, 0.02, 0);
  scrollGroup.add(cityGroup, natureGroup, lanternGroup);
  group.add(auroraGroup, waterMesh);

  const foliageMats: THREE.MeshStandardMaterial[] = [];
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2b22', roughness: 0.9 });
  const winGlowMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.6 });
  const neonPinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', emissive: '#ec4899', emissiveIntensity: 2.2 });
  const neonCyanMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 2.0 });

  for (let i = 0; i < 14; i++) {
    const h = 8 + ((i * 37) % 14), w = 2.8 + ((i * 13) % 3);
    const mat = new THREE.MeshStandardMaterial({ color: '#181e2c', roughness: 0.6, metalness: 0.4 });
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.2), mat);
    bldg.position.set((i % 2 === 0 ? 1 : -1) * (8.5 + (i % 3) * 2.6), h * 0.5, -34 + i * 5.2);
    const accent = i % 3 === 0 ? neonPinkMat : i % 3 === 1 ? neonCyanMat : winGlowMat;
    for (let row = 0; row < 3; row++) {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(w * 0.78, 0.24, 3.3), row === 1 ? winGlowMat : accent);
      strip.position.y = -h * 0.2 + row * (h * 0.24);
      bldg.add(strip);
    }
    cityGroup.add(bldg);
  }

  for (let i = 0; i < 16; i++) {
    const t = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 2.5, 8), trunkMat);
    trunk.position.y = 1.25;
    const crownMat = new THREE.MeshStandardMaterial({ color: '#e99eb6', roughness: 0.85 });
    foliageMats.push(crownMat);
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.45, 10, 8), crownMat);
    crown.scale.set(1.15, 0.85, 1.05); crown.position.y = 3.0;
    t.add(trunk, crown);
    t.position.set((i % 2 === 0 ? 1 : -1) * (5.2 + (i % 3) * 2.1), 0, -34 + i * 4.7);
    natureGroup.add(t);
  }

  const lanternMat = new THREE.MeshStandardMaterial({ color: '#ffd996', emissive: '#ff9e2c', emissiveIntensity: 2.3 });
  for (let i = 0; i < 16; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 8), lanternMat);
    l.position.set((i % 2 === 0 ? 1 : -1) * (4.2 + (i % 5) * 1.9), 2.5 + (i % 4) * 1.4, -30 + i * 4.0);
    lanternGroup.add(l);
  }

  const auroraMat = new THREE.MeshBasicMaterial({ color: '#34d399', transparent: true, opacity: 0.24, side: THREE.DoubleSide, fog: false });
  const auroraRibbon = new THREE.Mesh(new THREE.PlaneGeometry(54, 9, 12, 1), auroraMat);
  auroraRibbon.position.set(0, 17, -38); auroraRibbon.rotation.z = -0.08;
  auroraGroup.add(auroraRibbon);

  const ridgeMat = new THREE.MeshStandardMaterial({ color: '#242c3b', roughness: 0.96, metalness: 0.0 });
  const ridgeGroup = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(11 + (i % 3) * 3, 14 + (i % 4) * 4, 6), ridgeMat);
    cone.position.set(Math.cos(ang) * 44, 6.2, Math.sin(ang) * 44);
    ridgeGroup.add(cone);
  }
  group.add(ridgeGroup);

  const stageById = new Map<string, VClipStageManifest>(VCLIP_STAGES_PLUGINS.map((m) => [m.id, m]));
  const cityBaseZ = cityGroup.children.map((c) => c.position.z);
  const treeBaseZ = natureGroup.children.map((c) => c.position.z);
  const lanternBaseZ = lanternGroup.children.map((c) => c.position.z);
  const wrapZ = (base: number, dz: number, half: number) => (((base - dz + half) % (half * 2) + half * 2) % (half * 2)) - half;

  const applyMap = (mapId: VClipMapId, gradeId: VClipColorGrade) => {
    const g = getColorGradeSpec(gradeId);
    const manifest = stageById.get(mapId) ?? VCLIP_STAGES_PLUGINS[0];
    const top = gradeId === 'sad_rain_blue' ? (manifest?.defaultSkyTop ?? g.skyHex) : g.skyHex;
    const mid = gradeId === 'sad_rain_blue' ? (manifest?.defaultSkyMid ?? g.fogHex) : g.fogHex;
    groundMat.color.set(manifest?.theme === 'snow' && gradeId === 'clean_daylight' ? manifest.defaultGround : g.groundTint);
    ridgeMat.color.set(g.isNight ? (gradeId === 'cyber_neon' ? '#2e1a4a' : '#1b2232') : gradeId === 'warm_sunset' ? '#6b3e3f' : '#536275');
    roadMat.color.set(g.isNight ? '#828fa5' : '#e5e9f0');
    sidewalkMat.color.set(g.isNight ? '#8b96a8' : gradeId === 'warm_sunset' ? '#ecd4cc' : '#edf0f5');
    curbMat.color.set(g.isNight ? '#8894a6' : '#e8edf2');

    if (activeSkyTex) activeSkyTex.dispose();
    activeSkyTex = makeSkyTexture(top, mid, g.groundTint);
    skyMat.map = activeSkyTex; skyMat.needsUpdate = true;

    cityGroup.visible = Boolean(manifest?.hasCityTowers);
    natureGroup.visible = Boolean(manifest?.hasNatureTrees);
    lanternGroup.visible = Boolean(manifest?.hasLanterns);
    auroraGroup.visible = Boolean(manifest?.hasAurora);
    waterMesh.visible = Boolean(manifest?.hasWater);
    if (manifest?.foliageColor) foliageMats.forEach((m) => m.color.set(manifest.foliageColor!));
  };

  const updateScroll = (scrollZ: number, timeSec: number, beatPulse01: number) => {
    const wrapped = ((scrollZ % 4.6) + 4.6) % 4.6;
    for (let i = 0; i < stripes.length; i++) stripes[i].position.z = -36 + i * 4.6 - wrapped;
    roadTex.offset.y = computeUvScrollOffset(scrollZ, 6.0);
    sidewalkTex.offset.y = computeUvScrollOffset(scrollZ, 4.0);
    curbTex.offset.y = computeUvScrollOffset(scrollZ, 3.0);
    for (let i = 0; i < cityBaseZ.length; i++) cityGroup.children[i].position.z = wrapZ(cityBaseZ[i], scrollZ, 36.4);
    for (let i = 0; i < treeBaseZ.length; i++) natureGroup.children[i].position.z = wrapZ(treeBaseZ[i], scrollZ, 37.6);
    for (let i = 0; i < lanternBaseZ.length; i++) lanternGroup.children[i].position.z = wrapZ(lanternBaseZ[i], scrollZ * 0.9, 32);
    neonPinkMat.emissiveIntensity = 1.8 + beatPulse01 * 1.4;
    neonCyanMat.emissiveIntensity = 1.6 + beatPulse01 * 1.3;
    lanternMat.emissiveIntensity = 2.0 + Math.sin(timeSec * 2.2) * 0.35 + beatPulse01 * 0.6;
    auroraMat.opacity = 0.2 + Math.sin(timeSec * 0.7) * 0.08 + beatPulse01 * 0.1;
  };

  const dispose = () => {
    if (activeSkyTex) activeSkyTex.dispose();
    roadTex.dispose(); sidewalkTex.dispose(); curbTex.dispose();
    skyGeo.dispose(); skyMat.dispose();
    const seenGeo = new Set<THREE.BufferGeometry>();
    const seenMat = new Set<THREE.Material>();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        if (!seenGeo.has(obj.geometry)) { seenGeo.add(obj.geometry); obj.geometry.dispose(); }
        const ms = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (const m of ms) if (!seenMat.has(m)) { seenMat.add(m); m.dispose(); }
      }
    });
  };

  const setSkyVisible = (visible: boolean) => {
    skyMesh.visible = visible;
  };

  return { group, anchors: PROMENADE_STAGE_ANCHORS, applyMap, updateScroll, setSkyVisible, dispose };
}
