import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';
import type { VClipSetpieceRef } from './types.ts';

function makeCafeWindowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 192;
  const ctx = c.getContext('2d')!;
  const bg = ctx.createLinearGradient(0, 0, 0, 192);
  bg.addColorStop(0, '#0f172a'); bg.addColorStop(1, '#1e293b');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 256, 192);
  const orbs = [[48, 92, 34, '#fbbf24'], [104, 128, 42, '#f59e0b'], [164, 78, 30, '#38bdf8'], [214, 134, 38, '#fb923c'], [72, 54, 24, '#fef3c7']] as const;
  for (const [x, y, r, col] of orbs) {
    const rg = ctx.createRadialGradient(x, y, 2, x, y, r);
    rg.addColorStop(0, col); rg.addColorStop(1, 'rgba(15,23,42,0)');
    ctx.globalAlpha = 0.65; ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 0.14; ctx.strokeStyle = '#cbd5e1';
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.moveTo(i * 15, (i * 23) % 120); ctx.lineTo(i * 15 - 6, (i * 23) % 120 + 28); ctx.stroke(); }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Kafe Malam — cozy brick-walled night cafe interior with glowing pendant lamps,
 * wooden espresso counter, bistro table, and soft rain-streaked street window bokeh.
 */
export function buildNightCafeSetpiece(): VClipSetpieceRef {
  const group = new THREE.Group();
  const floorMat = new THREE.MeshStandardMaterial({ color: '#3b281e', roughness: 0.78, metalness: 0.05 });
  const brickMat = new THREE.MeshStandardMaterial({ color: '#5c3329', roughness: 0.9, metalness: 0.02 });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6f4e37', roughness: 0.65, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d4a359', roughness: 0.28, metalness: 0.86 });
  const lampMat = new THREE.MeshStandardMaterial({ color: '#fff2cf', emissive: '#f59e0b', emissiveIntensity: 2.7 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(8, 0.14, 14), floorMat);
  floor.position.set(0.4, 0.01, -0.4);
  floor.receiveShadow = true;
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(0.22, 4.2, 14), brickMat);
  backWall.position.set(3.05, 2.1, -0.4);
  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(8, 0.16, 14), floorMat);
  ceiling.position.set(0.4, 4.15, -0.4);
  group.add(floor, backWall, ceiling);

  const winTex = makeCafeWindowTex();
  const winBack = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.9), new THREE.MeshBasicMaterial({ map: winTex, fog: false }));
  winBack.rotation.y = -Math.PI * 0.5;
  winBack.position.set(2.92, 1.95, 1.55);
  const sideWall = new THREE.Mesh(new THREE.BoxGeometry(8, 4.2, 0.22), floorMat);
  sideWall.position.set(0.4, 2.1, -6.9);
  group.add(winBack, sideWall);

  // Espresso counter & small bistro table + cup
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.95, 3.2), woodMat);
  counter.position.set(2.48, 0.55, -2.55);
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.08, 3.32), floorMat);
  counterTop.position.set(2.48, 1.05, -2.55);
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.44, 0.05, 18), woodMat);
  tableTop.position.set(1.65, 0.78, -0.15);
  const tableLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 0.72, 10), brassMat);
  tableLeg.position.set(1.65, 0.42, -0.15);
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.1, 10), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.25 }));
  cup.position.set(1.58, 0.85, -0.1);
  group.add(counter, counterTop, tableTop, tableLeg, cup);

  // Two hanging brass pendant lamps
  for (const lz of [-1.7, 0.45]) {
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 6), brassMat);
    cord.position.set(1.75, 3.4, lz);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.22, 14), brassMat);
    shade.position.set(1.75, 2.7, lz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 10), lampMat);
    bulb.position.set(1.75, 2.58, lz);
    group.add(cord, shade, bulb);
  }
  const warmLight = new THREE.PointLight('#ffbd70', 18, 14);
  warmLight.position.set(1.4, 2.5, -0.4);
  group.add(warmLight);

  return {
    group,
    update: (timeSec, beatPulse01) => {
      lampMat.emissiveIntensity = 2.4 + Math.sin(timeSec * 1.9) * 0.2 + beatPulse01 * 0.55;
      warmLight.intensity = 17 + beatPulse01 * 4;
    },
    dispose: () => { winTex.dispose(); disposeObject3D(group); },
  };
}
