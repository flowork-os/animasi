import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { ColorTunnelStation } from '../../sim/colorMode/index.ts';
import type { EpisodeLang } from '../../sim/eduAutoDirector.ts';
import { getPaintColorLabel } from '../../sim/colorMode/index.ts';
import { attachTunnelAdBillboard, type AttachedAdBillboard } from './roadAndAdBuilder.ts';

export interface PaintArchEntry {
  group: THREE.Group;
  stationIndex: number;
  ledMat: THREE.MeshStandardMaterial;
  sprayCurtainMat: THREE.MeshBasicMaterial;
  exitPadMat: THREE.MeshStandardMaterial;
  marqueeTex: THREE.CanvasTexture;
  adRig: AttachedAdBillboard;
}

function createArchMarqueeTexture(station: ColorTunnelStation, lang: EpisodeLang): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 148;
  const ctx = canvas.getContext('2d')!;
  const colorName = getPaintColorLabel(station.toColor, lang).toUpperCase();

  // Vibrant gradient themed directly to the tunnel's color (never plain black)
  const grad = ctx.createLinearGradient(0, 0, 512, 148);
  grad.addColorStop(0, station.toColor.accentHex);
  grad.addColorStop(0.5, station.toColor.hex);
  grad.addColorStop(1, station.toColor.accentHex);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 148);

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(8, 8, 496, 132);

  // Number badge left (high-contrast white pill)
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(66, 74, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = station.toColor.accentHex;
  ctx.font = '900 42px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(station.index + 1), 66, 76);

  // Color label with crisp dark shadow for instant readability on bright colors (yellow/cyan/pink)
  const fontSize = colorName.length >= 10 ? 36 : colorName.length >= 8 ? 44 : 52;
  ctx.shadowColor = 'rgba(0,0,0,0.48)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${fontSize}px "Plus Jakarta Sans", sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(colorName, 296, 62, 360);

  ctx.shadowBlur = 5;
  ctx.fillStyle = '#fffbeb';
  ctx.font = '800 21px "Plus Jakarta Sans", sans-serif';
  ctx.fillText(lang === 'en' ? 'PAINT TUNNEL' : 'TEROWONGAN CAT', 296, 110);
  ctx.shadowBlur = 0;

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPaintArch(
  station: ColorTunnelStation,
  groundY: number,
  lang: EpisodeLang,
  adItem: AdBillboardItem,
): PaintArchEntry {
  const group = new THREE.Group();
  group.position.set(station.x, groundY, station.z);
  group.rotation.y = station.headingRad;

  // Tunnel body, canopy & marquee frame match the station's target color vibrantly!
  const bodyMat = new THREE.MeshStandardMaterial({
    color: station.toColor.hex,
    emissive: station.toColor.hex,
    emissiveIntensity: 0.14,
    roughness: 0.36,
    metalness: 0.12,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: station.toColor.accentHex,
    emissive: station.toColor.hex,
    emissiveIntensity: 0.08,
    roughness: 0.44,
    metalness: 0.2,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc',
    roughness: 0.3,
    metalness: 0.08,
  });
  const ledMat = new THREE.MeshStandardMaterial({
    color: station.toColor.glowHex,
    emissive: station.toColor.hex,
    emissiveIntensity: 0.95,
    roughness: 0.18,
    metalness: 0.1,
  });
  const nozzleMat = new THREE.MeshStandardMaterial({
    color: '#e2e8f0',
    roughness: 0.25,
    metalness: 0.65,
  });
  const sprayCurtainMat = new THREE.MeshBasicMaterial({
    color: station.toColor.hex,
    transparent: true,
    opacity: 0.12,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const exitPadMat = new THREE.MeshStandardMaterial({
    color: station.toColor.hex,
    emissive: station.toColor.hex,
    emissiveIntensity: 0.32,
    roughness: 0.45,
    metalness: 0.08,
  });

  // Left and right colorful tunnel walls grounded firmly below terrain
  const pillarGeo = new THREE.BoxGeometry(1.4, 8.2, 8.2);
  const footGeo = new THREE.BoxGeometry(1.72, 1.35, 8.55);
  for (const sx of [-4.8, 4.8]) {
    const pillar = new THREE.Mesh(pillarGeo, bodyMat);
    pillar.position.set(sx, 3.1, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const foot = new THREE.Mesh(footGeo, accentMat);
    foot.position.set(sx, 0.35, 0);
    group.add(foot);

    // Bright white outer vertical accent ribs for crisp toy-studio look
    for (const sz of [4.12, -4.12]) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.28, 7.2, 0.28), whiteTrimMat);
      rib.position.set(sx > 0 ? sx + 0.62 : sx - 0.62, 3.65, sz);
      group.add(rib);

      const strip = new THREE.Mesh(new THREE.BoxGeometry(0.34, 6.8, 0.34), ledMat);
      strip.position.set(sx > 0 ? sx - 0.62 : sx + 0.62, 3.6, sz > 0 ? 4.08 : -4.08);
      group.add(strip);
    }

    // Horizontal color accent bands along side walls
    const band = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.42, 8.34), whiteTrimMat);
    band.position.set(sx, 4.9, 0);
    group.add(band);
  }

  // Colorful overhead canopy roof with crisp white trim band
  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.4, 1.2, 8.8), bodyMat);
  roof.position.set(0, 7.55, 0);
  roof.castShadow = true;
  group.add(roof);

  const roofCap = new THREE.Mesh(new THREE.BoxGeometry(11.7, 0.28, 9.05), whiteTrimMat);
  roofCap.position.set(0, 8.12, 0);
  group.add(roofCap);

  for (const sz of [4.38, -4.38]) {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(11.3, 0.34, 0.32), ledMat);
    trim.position.set(0, 7.05, sz);
    group.add(trim);
  }

  // Colored marquee housing sitting cleanly atop the canopy
  const marqueeTex = createArchMarqueeTexture(station, lang);
  const marqueeMat = new THREE.MeshBasicMaterial({ map: marqueeTex });
  const marqueeFront = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.35), marqueeMat);
  marqueeFront.position.set(0, 9.35, 4.28);
  group.add(marqueeFront);

  const marqueeBack = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 2.35), marqueeMat);
  marqueeBack.position.set(0, 9.35, -4.28);
  marqueeBack.rotation.y = Math.PI;
  group.add(marqueeBack);

  const marqueeFrame = new THREE.Mesh(new THREE.BoxGeometry(9.2, 2.65, 8.2), accentMat);
  marqueeFrame.position.set(0, 9.35, 0);
  group.add(marqueeFrame);

  // Overhead monetizable Reklame billboard crowning EVERY paint tunnel
  const adRig = attachTunnelAdBillboard(group, adItem, 10.65);

  // Overhead spray nozzles
  const nozzleGeo = new THREE.CylinderGeometry(0.24, 0.36, 0.7, 10);
  for (const nx of [-2.8, -0.95, 0.95, 2.8]) {
    const nozzle = new THREE.Mesh(nozzleGeo, nozzleMat);
    nozzle.position.set(nx, 6.7, 0);
    group.add(nozzle);
  }

  // Translucent spray mist curtain planes inside tunnel
  const curtainGeo = new THREE.PlaneGeometry(8.2, 6.6);
  for (const cz of [-1.4, 0.4, 2.2]) {
    const curtain = new THREE.Mesh(curtainGeo, sprayCurtainMat);
    curtain.position.set(0, 3.3, cz);
    group.add(curtain);
  }

  // Glowing color pad at tunnel exit
  const exitPad = new THREE.Mesh(new THREE.BoxGeometry(7.8, 0.14, 7.6), exitPadMat);
  exitPad.position.set(0, 0.16, -8.2);
  exitPad.receiveShadow = true;
  group.add(exitPad);

  return { group, stationIndex: station.index, ledMat, sprayCurtainMat, exitPadMat, marqueeTex, adRig };
}

export function disposeColorObjectTree(obj: THREE.Object3D): void {
  const geos = new Set<THREE.BufferGeometry>();
  const mats = new Set<THREE.Material>();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.geometry) geos.add(mesh.geometry);
    const mat = mesh.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => { if (m) mats.add(m); });
    } else if (mat) {
      mats.add(mat);
    }
  });
  geos.forEach((g) => g.dispose());
  mats.forEach((m) => m.dispose());
}
