import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { GARAGE_BAY_SPACING, type GarageBaySpec, type GarageMatchRound } from '../../sim/garageMatch/index.ts';
import { attachTunnelAdBillboard, resolveTunnelAdItem, type AttachedAdBillboard } from '../colorTunnel/roadAndAdBuilder.ts';

export interface GarageBayEntry {
  bayIndex: number;
  group: THREE.Group;
  doorMesh: THREE.Mesh;
  doorClosedY: number;
  doorOpenY: number;
  stripMat: THREE.MeshStandardMaterial;
  padMat: THREE.MeshStandardMaterial;
  signTex: THREE.CanvasTexture;
}

export interface GarageRowBuild {
  group: THREE.Group;
  bays: GarageBayEntry[];
  adRig: AttachedAdBillboard;
}

function createBaySignTexture(bay: GarageBaySpec, lang: EpisodeLang): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 192;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bay.accentHex;
  ctx.fillRect(0, 0, 512, 192);
  ctx.fillStyle = bay.colorHex;
  ctx.fillRect(10, 10, 492, 172);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 492, 172);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'bold 64px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(bay.icon, 256, 66);

  const label = (lang === 'en' ? bay.labelEn : bay.labelId).toUpperCase();
  ctx.font = label.length > 12 ? '900 38px sans-serif' : '900 46px sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 8;
  ctx.fillText(label, 256, 138);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildSingleBay(bay: GarageBaySpec, lang: EpisodeLang, baseY: number): GarageBayEntry {
  const g = new THREE.Group();
  g.position.set(bay.bayX, baseY, bay.bayZ);

  const width = 7.4;
  const depth = 6.2;
  const wallH = 4.9 * bay.doorHeightScale + 1.2;
  const doorH = 4.1 * bay.doorHeightScale;
  const doorW = 5.4;

  const wallMat = new THREE.MeshStandardMaterial({ color: bay.colorHex, roughness: 0.42, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.12 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.05 });
  const stripMat = new THREE.MeshStandardMaterial({ color: bay.glowHex, emissive: bay.colorHex, emissiveIntensity: 0.75, roughness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: bay.colorHex, emissive: bay.colorHex, emissiveIntensity: 0.25, roughness: 0.5 });

  // Side walls, back wall & roof
  const sideGeo = new THREE.BoxGeometry(0.95, wallH, depth);
  const leftW = new THREE.Mesh(sideGeo, wallMat);
  leftW.position.set(-width * 0.5 + 0.475, wallH * 0.5, 0);
  const rightW = new THREE.Mesh(sideGeo, wallMat);
  rightW.position.set(width * 0.5 - 0.475, wallH * 0.5, 0);
  const backW = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, 0.8), interiorMat);
  backW.position.set(0, wallH * 0.5, -depth * 0.5 + 0.4);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.6, 0.65, depth + 0.8), wallMat);
  roof.position.set(0, wallH + 0.32, 0.15);
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.24, wallH - doorH + 0.08, 0.92), trimMat);
  header.position.set(0, doorH + (wallH - doorH) * 0.5 + 0.02, depth * 0.5 - 0.36);
  g.add(leftW, rightW, backW, roof, header);

  // Inner dark floor & glowing approach pad
  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.2, 0.14, depth - 0.4), interiorMat);
  innerFloor.position.set(0, 0.07, 0);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.12, 8.0), padMat);
  pad.position.set(0, 0.06, depth * 0.5 + 3.8);
  g.add(innerFloor, pad);

  // Glowing LED frame around doorway (pushed forward to clear header and side walls cleanly)
  const sideStripGeo = new THREE.BoxGeometry(0.26, doorH, 0.24);
  const sL = new THREE.Mesh(sideStripGeo, stripMat);
  sL.position.set(-doorW * 0.5 - 0.13, doorH * 0.5, depth * 0.5 + 0.16);
  const sR = new THREE.Mesh(sideStripGeo, stripMat);
  sR.position.set(doorW * 0.5 + 0.13, doorH * 0.5, depth * 0.5 + 0.16);
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.52, 0.28, 0.24), stripMat);
  topStrip.position.set(0, doorH + 0.14, depth * 0.5 + 0.16);
  g.add(sL, sR, topStrip);

  // Animated roller door (inset cleanly inside the bay opening)
  const doorMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.22 });
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.24), doorMat);
  const doorClosedY = doorH * 0.5;
  const doorOpenY = doorH + doorH * 0.48;
  doorMesh.position.set(0, doorClosedY, depth * 0.5 - 0.34);
  g.add(doorMesh);

  // Large crisp signboard right above the doorway
  const signTex = createBaySignTexture(bay, lang);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.4, 2.55),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signMesh.position.set(0, wallH + 1.95, depth * 0.5 + 0.36);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(width - 0.1, 2.8, 0.26), trimMat);
  signBack.position.set(0, wallH + 1.95, depth * 0.5 + 0.2);
  g.add(signBack, signMesh);

  return { bayIndex: bay.bayIndex, group: g, doorMesh, doorClosedY, doorOpenY, stripMat, padMat, signTex };
}

export function buildGarageBayRow(
  round: GarageMatchRound,
  lang: EpisodeLang,
  baseY: number,
  adItems?: readonly AdBillboardItem[],
): GarageRowBuild {
  const group = new THREE.Group();
  const bays = round.bays.map((b) => buildSingleBay(b, lang, baseY));
  bays.forEach((b) => group.add(b.group));

  // Wide asphalt apron connecting all 3 bays to the starting zone
  const apronW = GARAGE_BAY_SPACING * round.bays.length + 3.0;
  const apron = new THREE.Mesh(
    new THREE.BoxGeometry(apronW, 0.12, 30.0),
    new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92, metalness: 0.04 }),
  );
  apron.position.set(0, baseY + 0.03, 2.5);
  apron.receiveShadow = true;
  group.add(apron);

  // Double-sided Reklame billboard centered above the garage row canopy
  const maxRoofY = Math.max(...round.bays.map((b) => 4.9 * b.doorHeightScale + 1.2));
  const adParent = new THREE.Group();
  adParent.position.set(0, baseY, -10.5);
  group.add(adParent);
  const adItem = resolveTunnelAdItem(adItems, round.adSlotIndex);
  const adRig = attachTunnelAdBillboard(adParent, adItem, maxRoofY + 3.4);

  return { group, bays, adRig };
}
