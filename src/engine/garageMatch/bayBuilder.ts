import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { EpisodeLang } from '../../sim/eduAutoDirector.ts';
import type { GarageBaySpec, GarageMatchRound } from '../../sim/garageMatch/index.ts';
import {
  attachTunnelAdBillboard,
  resolveTunnelAdItem,
  type AttachedAdBillboard,
} from '../colorTunnel/roadAndAdBuilder.ts';

export interface GarageBayEntry {
  bayIndex: number;
  group: THREE.Group;
  doorMesh: THREE.Mesh;
  doorClosedY: number;
  doorOpenY: number;
  stripMat: THREE.MeshStandardMaterial;
  padMat: THREE.MeshStandardMaterial;
  signTex: THREE.CanvasTexture;
  ctaTex: THREE.CanvasTexture;
  adRig: AttachedAdBillboard;
}

export interface GarageStopsBuild {
  group: THREE.Group;
  bays: GarageBayEntry[];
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

function createCtaBadgeTexture(bay: GarageBaySpec): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = bay.ctaBadgeAccent;
  ctx.fillRect(0, 0, 512, 144);
  ctx.fillStyle = bay.ctaBadgeColor;
  ctx.fillRect(8, 8, 496, 128);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 128);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '900 60px sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(`${bay.ctaIcon} ${bay.ctaLabel}`, 256, 74);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function buildSingleBay(
  bay: GarageBaySpec,
  lang: EpisodeLang,
  groundY: number,
  adItem: AdBillboardItem,
): GarageBayEntry {
  const g = new THREE.Group();
  g.name = `garage_adventure_stop_${bay.bayIndex}_${bay.ctaKey}`;
  g.position.set(bay.bayX, groundY, bay.bayZ);
  g.rotation.y = bay.headingRad;

  const width = 7.6;
  const depth = 6.4;
  const wallH = 4.9 * bay.doorHeightScale + 1.2;
  const doorH = 4.1 * bay.doorHeightScale;
  const doorW = 5.4;

  const wallMat = new THREE.MeshStandardMaterial({ color: bay.colorHex, roughness: 0.42, metalness: 0.08 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35, metalness: 0.12 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85, metalness: 0.05 });
  const apronMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.92, metalness: 0.04 });
  const stripMat = new THREE.MeshStandardMaterial({ color: bay.glowHex, emissive: bay.colorHex, emissiveIntensity: 0.75, roughness: 0.25 });
  const padMat = new THREE.MeshStandardMaterial({ color: bay.colorHex, emissive: bay.colorHex, emissiveIntensity: 0.28, roughness: 0.5 });

  // Solid foundation plinth so sloped maps never show gaps under the garage
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(width + 1.4, 2.2, depth + 1.2), apronMat);
  plinth.position.set(0, -1.04, 0);
  g.add(plinth);

  const sideGeo = new THREE.BoxGeometry(0.98, wallH, depth);
  const leftW = new THREE.Mesh(sideGeo, wallMat);
  leftW.position.set(-width * 0.5 + 0.49, wallH * 0.5, 0);
  const rightW = new THREE.Mesh(sideGeo, wallMat);
  rightW.position.set(width * 0.5 - 0.49, wallH * 0.5, 0);
  const backW = new THREE.Mesh(new THREE.BoxGeometry(width, wallH, 0.82), interiorMat);
  backW.position.set(0, wallH * 0.5, -depth * 0.5 + 0.41);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(width + 0.7, 0.68, depth + 0.9), wallMat);
  roof.position.set(0, wallH + 0.34, 0.15);
  const header = new THREE.Mesh(new THREE.BoxGeometry(width + 0.28, wallH - doorH + 0.08, 0.94), trimMat);
  header.position.set(0, doorH + (wallH - doorH) * 0.5 + 0.02, depth * 0.5 - 0.38);
  g.add(leftW, rightW, backW, roof, header);

  const innerFloor = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.3, 0.14, depth - 0.3), interiorMat);
  innerFloor.position.set(0, 0.07, 0);
  const pad = new THREE.Mesh(new THREE.BoxGeometry(doorW + 1.8, 0.14, 11.4), apronMat);
  pad.position.set(0, 0.06, depth * 0.5 + 5.6);
  const glowPad = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.6, 0.14, 8.2), padMat);
  glowPad.position.set(0, 0.08, depth * 0.5 + 4.0);
  g.add(innerFloor, pad, glowPad);

  const sideStripGeo = new THREE.BoxGeometry(0.28, doorH, 0.24);
  const sL = new THREE.Mesh(sideStripGeo, stripMat);
  sL.position.set(-doorW * 0.5 - 0.14, doorH * 0.5, depth * 0.5 + 0.16);
  const sR = new THREE.Mesh(sideStripGeo, stripMat);
  sR.position.set(doorW * 0.5 + 0.14, doorH * 0.5, depth * 0.5 + 0.16);
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(doorW + 0.56, 0.28, 0.24), stripMat);
  topStrip.position.set(0, doorH + 0.14, depth * 0.5 + 0.16);
  g.add(sL, sR, topStrip);

  const doorMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.45, metalness: 0.22 });
  const doorMesh = new THREE.Mesh(new THREE.BoxGeometry(doorW, doorH, 0.24), doorMat);
  const doorClosedY = doorH * 0.5;
  const doorOpenY = doorH + doorH * 0.48;
  doorMesh.position.set(0, doorClosedY, depth * 0.5 - 0.34);
  g.add(doorMesh);

  // Garage label + icon signboard above doorway
  const signTex = createBaySignTexture(bay, lang);
  const signMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 0.3, 2.25),
    new THREE.MeshBasicMaterial({ map: signTex }),
  );
  signMesh.position.set(0, wallH + 1.85, depth * 0.5 + 0.36);
  const signBack = new THREE.Mesh(new THREE.BoxGeometry(width, 2.5, 0.28), trimMat);
  signBack.position.set(0, wallH + 1.85, depth * 0.5 + 0.2);
  g.add(signBack, signMesh);

  // Bold LIKE / COMMENT / SHARE badge right below the Reklame billboard (no A/B/C)
  const ctaTex = createCtaBadgeTexture(bay);
  const ctaFront = new THREE.Mesh(
    new THREE.PlaneGeometry(width - 1.0, 1.55),
    new THREE.MeshBasicMaterial({ map: ctaTex }),
  );
  ctaFront.position.set(0, wallH + 3.9, depth * 0.5 + 0.38);
  const ctaBack = new THREE.Mesh(new THREE.BoxGeometry(width - 0.7, 1.75, 0.24), trimMat);
  ctaBack.position.set(0, wallH + 3.9, depth * 0.5 + 0.24);
  g.add(ctaBack, ctaFront);

  // Compact double-sided Reklame banner set back on the rear roof ridge so it stays visible without crowding zoom/focus
  const adParent = new THREE.Group();
  adParent.position.set(0, wallH + 4.85, -1.65);
  adParent.scale.setScalar(0.68);
  g.add(adParent);
  const adRig = attachTunnelAdBillboard(adParent, adItem, 0);

  return {
    bayIndex: bay.bayIndex,
    group: g,
    doorMesh,
    doorClosedY,
    doorOpenY,
    stripMat,
    padMat,
    signTex,
    ctaTex,
    adRig,
  };
}

/**
 * Builds the 3 freestanding garage landmarks spread across the map for one round.
 */
export function buildAdventureGarageStops(
  round: GarageMatchRound,
  lang: EpisodeLang,
  groundSampler: (x: number, z: number) => number,
  adItems?: readonly AdBillboardItem[],
): GarageStopsBuild {
  const group = new THREE.Group();
  group.name = `garage_adventure_stops_r${round.roundIndex}`;
  const bays = round.bays.map((b) => {
    const gy = groundSampler(b.bayX, b.bayZ);
    const adItem = resolveTunnelAdItem(adItems, b.adSlotIndex);
    return buildSingleBay(b, lang, gy, adItem);
  });
  bays.forEach((b) => group.add(b.group));
  return { group, bays };
}
