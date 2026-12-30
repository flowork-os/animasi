import * as THREE from 'three';

export interface WaypointTextureCache {
  getWaypointNumberTex: (num: number, isStart: boolean) => THREE.CanvasTexture;
  dispose: () => void;
}

export function createWaypointTextureCache(): WaypointTextureCache {
  const cache = new Map<string, THREE.CanvasTexture>();

  const getWaypointNumberTex = (num: number, isStart: boolean): THREE.CanvasTexture => {
    const key = `${num}:${isStart ? 's' : 'm'}`;
    const hit = cache.get(key);
    if (hit) return hit;

    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    if (ctx) {
      ctx.fillStyle = isStart ? '#10b981' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(48, 48, 40, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 7;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = '900 46px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(num), 48, 51);
    }

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    cache.set(key, tex);
    return tex;
  };

  const dispose = () => {
    cache.forEach((tex) => tex.dispose());
    cache.clear();
  };

  return { getWaypointNumberTex, dispose };
}
