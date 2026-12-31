import * as THREE from 'three';
import type { VClipColorGrade, VClipMapId } from '../../sim/vclip/index.ts';
import { getColorGradeSpec } from '../../sim/vclip/index.ts';

export interface VClipBackdropHandle {
  group: THREE.Group;
  applyMap: (mapId: VClipMapId, gradeId: VClipColorGrade) => void;
  updateScroll: (scrollZ: number, timeSec: number, beatPulse01: number) => void;
  dispose: () => void;
}

function makeSkyTexture(topHex: string, midHex: string, bottomHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 4;
  c.height = 256;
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

/**
 * Builds distinct atmospheric midground landmarks per VClipMapId so every mood
 * preset and storyboard segment immediately transforms the visual world.
 */
export function createVClipBackdrop(): VClipBackdropHandle {
  const group = new THREE.Group();
  const scrollGroup = new THREE.Group();
  group.add(scrollGroup);

  const skyGeo = new THREE.SphereGeometry(68, 24, 16);
  const skyMat = new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false });
  const skyMesh = new THREE.Mesh(skyGeo, skyMat);
  group.add(skyMesh);
  let activeSkyTex: THREE.CanvasTexture | null = null;

  // Ground plane + sidewalk promenade + road lane markings
  const groundMat = new THREE.MeshStandardMaterial({ color: '#2b313d', roughness: 0.92, metalness: 0.05 });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  group.add(ground);

  const roadMat = new THREE.MeshStandardMaterial({ color: '#141820', roughness: 0.48, metalness: 0.16 });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(6.0, 120), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(-2.9, 0.0, 0);
  road.receiveShadow = true;
  group.add(road);

  const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#454e5d', roughness: 0.85, metalness: 0.06 });
  const sidewalk = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.12, 120), sidewalkMat);
  sidewalk.position.set(2.6, 0.02, 0);
  sidewalk.receiveShadow = true;
  group.add(sidewalk);

  const curbMat = new THREE.MeshStandardMaterial({ color: '#6b7585', roughness: 0.72, metalness: 0.08 });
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

  // Reusable landmark pools
  const towerMats: THREE.MeshStandardMaterial[] = [];
  const foliageMats: THREE.MeshStandardMaterial[] = [];
  const cityGroup = new THREE.Group();
  const natureGroup = new THREE.Group();
  const lanternGroup = new THREE.Group();
  const auroraGroup = new THREE.Group();
  scrollGroup.add(cityGroup, natureGroup, lanternGroup);
  group.add(auroraGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#3b2b22', roughness: 0.9 });
  const winGlowMat = new THREE.MeshStandardMaterial({ color: '#fde68a', emissive: '#f59e0b', emissiveIntensity: 1.6 });
  const neonPinkMat = new THREE.MeshStandardMaterial({ color: '#f472b6', emissive: '#ec4899', emissiveIntensity: 2.2 });
  const neonCyanMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0ea5e9', emissiveIntensity: 2.0 });

  for (let i = 0; i < 14; i++) {
    const h = 8 + ((i * 37) % 14);
    const w = 2.8 + ((i * 13) % 3);
    const mat = new THREE.MeshStandardMaterial({ color: '#181e2c', roughness: 0.6, metalness: 0.4 });
    towerMats.push(mat);
    const bldg = new THREE.Mesh(new THREE.BoxGeometry(w, h, 3.2), mat);
    const side = i % 2 === 0 ? 1 : -1;
    bldg.position.set(side === 1 ? 8.5 + (i % 3) * 2.6 : -9.5 - (i % 3) * 2.6, h * 0.5, -34 + i * 5.2);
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
    crown.scale.set(1.15, 0.85, 1.05);
    crown.position.y = 3.0;
    t.add(trunk, crown);
    const side = i % 2 === 0 ? 1 : -1;
    t.position.set(side === 1 ? 5.2 + (i % 3) * 2.1 : -7.6 - (i % 3) * 2.2, 0, -34 + i * 4.7);
    natureGroup.add(t);
  }

  const lanternMat = new THREE.MeshStandardMaterial({ color: '#ffd996', emissive: '#ff9e2c', emissiveIntensity: 2.3 });
  for (let i = 0; i < 16; i++) {
    const l = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.34, 8), lanternMat);
    l.position.set((i % 2 === 0 ? 1 : -1) * (4.2 + (i % 5) * 1.9), 2.5 + (i % 4) * 1.4, -30 + i * 4.0);
    lanternGroup.add(l);
  }

  // Soft distant aurora ribbon
  const auroraMat = new THREE.MeshBasicMaterial({
    color: '#34d399',
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    fog: false,
  });
  const auroraRibbon = new THREE.Mesh(new THREE.PlaneGeometry(54, 9, 12, 1), auroraMat);
  auroraRibbon.position.set(0, 17, -38);
  auroraRibbon.rotation.z = -0.08;
  auroraGroup.add(auroraRibbon);

  // Subtle distant mountain silhouette ring
  const ridgeMat = new THREE.MeshStandardMaterial({ color: '#242c3b', roughness: 0.96, metalness: 0.0 });
  const ridgeGroup = new THREE.Group();
  for (let i = 0; i < 10; i++) {
    const ang = (i / 10) * Math.PI * 2;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(11 + (i % 3) * 3, 14 + (i % 4) * 4, 6), ridgeMat);
    cone.position.set(Math.cos(ang) * 44, 6.2, Math.sin(ang) * 44);
    ridgeGroup.add(cone);
  }
  group.add(ridgeGroup);

  const applyMap = (mapId: VClipMapId, gradeId: VClipColorGrade) => {
    const g = getColorGradeSpec(gradeId);
    let top = g.skyHex;
    let mid = g.fogHex;
    let bot = g.groundTint;
    let crownHex = '#4f6d52';
    let showCity = false;
    let showNature = true;
    let showLanterns = false;
    let showAurora = false;

    if (mapId === 'lembah_sakura') {
      top = gradeId === 'clean_daylight' ? '#7ea9d6' : '#58384e';
      mid = gradeId === 'clean_daylight' ? '#e7cbd7' : '#b87687';
      crownHex = '#f3a6bf';
    } else if (mapId === 'kota_cyberpunk' || mapId === 'kota_terbengkalai' || mapId === 'darat') {
      showCity = true;
      showNature = mapId === 'darat';
      crownHex = '#3c5a46';
    } else if (mapId === 'festival_lampion') {
      showLanterns = true;
      showNature = true;
      crownHex = '#3d405b';
    } else if (mapId === 'teluk_aurora') {
      showAurora = true;
      showNature = true;
      crownHex = '#31524a';
    } else if (mapId === 'salju') {
      crownHex = '#cbd5e1';
      groundMat.color.set('#b8c4d4');
    } else if (mapId === 'pesisir') {
      top = gradeId === 'warm_sunset' ? '#4f2c3e' : '#6da6d6';
      mid = gradeId === 'warm_sunset' ? '#e08b60' : '#cbe2f0';
      crownHex = '#4b7a57';
    } else if (mapId === 'hutan_kunang') {
      showLanterns = true;
      crownHex = '#2f5243';
    }

    if (mapId !== 'salju') groundMat.color.set(g.groundTint);
    ridgeMat.color.set(g.isNight ? '#1b2232' : '#536275');
    roadMat.color.set(g.isNight ? '#161a23' : '#2d333d');
    sidewalkMat.color.set(g.isNight ? '#343c4a' : '#737982');

    if (activeSkyTex) activeSkyTex.dispose();
    activeSkyTex = makeSkyTexture(top, mid, bot);
    skyMat.map = activeSkyTex;
    skyMat.needsUpdate = true;

    cityGroup.visible = showCity;
    natureGroup.visible = showNature;
    lanternGroup.visible = showLanterns;
    auroraGroup.visible = showAurora;
    foliageMats.forEach((m) => m.color.set(crownHex));
  };

  const updateScroll = (scrollZ: number, timeSec: number, beatPulse01: number) => {
    const wrapped = ((scrollZ % 4.6) + 4.6) % 4.6;
    for (let i = 0; i < stripes.length; i++) {
      stripes[i].position.z = -36 + i * 4.6 - wrapped;
    }
    neonPinkMat.emissiveIntensity = 1.8 + beatPulse01 * 1.4;
    neonCyanMat.emissiveIntensity = 1.6 + beatPulse01 * 1.3;
    lanternMat.emissiveIntensity = 2.0 + Math.sin(timeSec * 2.2) * 0.35 + beatPulse01 * 0.6;
    auroraMat.opacity = 0.2 + Math.sin(timeSec * 0.7) * 0.08 + beatPulse01 * 0.1;
  };

  const dispose = () => {
    if (activeSkyTex) activeSkyTex.dispose();
    skyGeo.dispose();
    skyMat.dispose();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, applyMap, updateScroll, dispose };
}
