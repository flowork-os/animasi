import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import type { PaintTunnelSpec } from '../../../sim/colorTunnel.ts';

export function createGrayscaleCurtainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.58)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 256 + ((i * 19) % 9);
      const w = 6 + (i % 4) * 3;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.96)' : 'rgba(235,235,235,0.82)';
      const len = 140 + ((i * 37) % 100);
      ctx.fillRect(x, 0, w, len);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, len, w * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createGrayscaleSprayFanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(76, 0);
    ctx.lineTo(124, 256);
    ctx.lineTo(4, 256);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 20; i++) {
      const dx = 18 + ((i * 29) % 92);
      const dy = 20 + ((i * 47) % 210);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createPaintSignTexture(label: string, hex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(hex);
    const luma = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
    const textCol = luma > 0.62 ? '#0f172a' : '#ffffff';

    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 112, 24);
    ctx.fill();

    ctx.lineWidth = 8;
    ctx.strokeStyle = luma > 0.62 ? '#0f172a' : 'rgba(255,255,255,0.92)';
    ctx.stroke();

    ctx.fillStyle = textCol;
    ctx.font = '900 58px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase().slice(0, 14), 256, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function updatePaintBoothColor(rig: ModelRig, spec: PaintTunnelSpec, labelOverride?: string): void {
  const col = new THREE.Color(spec.hex);
  const label = (labelOverride ?? spec.nameEn).trim() || spec.nameEn;

  const paintMats = rig.bodyGroup.userData.paintBoothMats as THREE.MeshStandardMaterial[] | undefined;
  if (paintMats) {
    for (const m of paintMats) {
      m.color.copy(col);
      m.emissive.copy(col);
    }
  }

  const curtain = rig.bodyGroup.getObjectByName('paint_curtain') as THREE.Mesh | undefined;
  if (curtain) (curtain.material as THREE.MeshBasicMaterial).color.copy(col);

  const fanMat = rig.bodyGroup.userData.paintFanMat as THREE.MeshBasicMaterial | undefined;
  if (fanMat) fanMat.color.copy(col);

  const signMat = rig.bodyGroup.userData.paintSignMat as THREE.MeshBasicMaterial | undefined;
  if (signMat) {
    const oldTex = signMat.map;
    signMat.map = createPaintSignTexture(label, spec.hex);
    signMat.needsUpdate = true;
    oldTex?.dispose();
  }
}

export function buildRollerMesh(
  length: number,
  radius: number,
  paintMat: THREE.MeshStandardMaterial,
  darkSteel: THREE.MeshStandardMaterial,
  vertical: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, length + 0.35, 10),
    darkSteel,
  );
  g.add(core);
  const bristleCount = 6;
  const segH = length / bristleCount;
  for (let i = 0; i < bristleCount; i++) {
    const y = -length / 2 + segH * (i + 0.5);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 0.88, segH * 0.86, 12), paintMat);
    ring.position.y = y;
    g.add(ring);
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + (i % 2) * 0.4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, segH * 0.65, radius * 0.55), paintMat);
      fin.position.set(Math.sin(a) * radius * 0.9, y, Math.cos(a) * radius * 0.9);
      fin.rotation.y = a;
      g.add(fin);
    }
  }
  if (!vertical) g.rotation.z = Math.PI / 2;
  return g;
}
