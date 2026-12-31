import * as THREE from 'three';

/** Bright radial sunburst cyclorama texture for crisp black 3D silhouette contrast. */
export function createShadowQuizBackdropTexture(accentHex = '#38bdf8'): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(256, 260, 28, 256, 260, 290);
    grad.addColorStop(0, '#fffef7');
    grad.addColorStop(0.38, '#fef3c7');
    grad.addColorStop(0.64, '#e0f2fe');
    grad.addColorStop(0.86, accentHex);
    grad.addColorStop(1, '#0f172a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.save();
    ctx.translate(256, 268);
    ctx.fillStyle = 'rgba(255,255,255,0.34)';
    for (let i = 0; i < 14; i += 1) {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      const a0 = (i * Math.PI * 2) / 14;
      ctx.arc(0, 0, 420, a0, a0 + Math.PI / 22);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Soft vertical fade texture so the spotlight beam never shows clipped polygon edges. */
export function createShadowQuizConeTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,252,225,0.45)');
    grad.addColorStop(0.35, 'rgba(255,248,200,0.22)');
    grad.addColorStop(0.75, 'rgba(255,244,180,0.08)');
    grad.addColorStop(1, 'rgba(255,244,180,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 64, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  return tex;
}

/** Concentric studio floor texture grounding the turntable inside the cyclorama dome. */
export function createShadowQuizFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(128, 128, 20, 128, 128, 128);
    grad.addColorStop(0, '#f8fafc');
    grad.addColorStop(0.45, '#cbd5e1');
    grad.addColorStop(0.78, '#475569');
    grad.addColorStop(1, '#1e293b');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
