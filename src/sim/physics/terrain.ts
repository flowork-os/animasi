import type { BrushSettings, MapPresetId, TerrainState, Vec3 } from '../types.ts';
import { getStandardMapPlugin } from '../../maps/registry.ts';

export function normalizeAngleDeg(deg: number): number {
  let d = deg % 360;
  if (d < 0) d += 360;
  return d;
}

export function createTerrainForPreset(
  presetId: MapPresetId,
  customSize?: number,
  customRes?: number,
): TerrainState {
  const plugin = getStandardMapPlugin(presetId);
  const size = customSize ?? plugin?.preset.terrainSize ?? plugin?.preset.size ?? 240;
  const res = customRes ?? plugin?.preset.gridRes ?? plugin?.preset.res ?? 57;
  const heights = new Float32Array(res * res);
  const paint = new Uint8Array(res * res);
  const half = size / 2;

  for (let iz = 0; iz < res; iz++) {
    const z = -half + (iz / Math.max(1, res - 1)) * size;
    for (let ix = 0; ix < res; ix++) {
      const x = -half + (ix / Math.max(1, res - 1)) * size;
      const idx = iz * res + ix;
      if (plugin?.sampleTerrain) {
        const s = plugin.sampleTerrain(x, z, size);
        heights[idx] = Number.isFinite(s.height) ? s.height : 0;
        paint[idx] = s.paint | 0;
      } else {
        heights[idx] = 0;
        paint[idx] = 1;
      }
    }
  }

  return { presetId, size, res, heights, paint, waterLevel: plugin?.preset.waterLevel ?? null, version: 1 };
}

export function sampleTerrainHeight(terrain: TerrainState, x: number, z: number): number {
  const { size, res, heights } = terrain;
  if (!heights || heights.length === 0 || res < 2) return 0;
  const half = size * 0.5;
  const u = Math.max(0, Math.min(1, (x + half) / size)) * (res - 1);
  const v = Math.max(0, Math.min(1, (z + half) / size)) * (res - 1);
  const x0 = Math.floor(u), z0 = Math.floor(v);
  const x1 = Math.min(res - 1, x0 + 1), z1 = Math.min(res - 1, z0 + 1);
  const fx = u - x0, fz = v - z0;
  const h00 = heights[z0 * res + x0] ?? 0, h10 = heights[z0 * res + x1] ?? 0;
  const h01 = heights[z1 * res + x0] ?? 0, h11 = heights[z1 * res + x1] ?? 0;
  return (h00 + (h10 - h00) * fx) + ((h01 + (h11 - h01) * fx) - (h00 + (h10 - h00) * fx)) * fz;
}

export function sampleSurfaceHeight(
  terrain: TerrainState,
  xOrObjs: number | readonly unknown[],
  zOrX: number,
  zArg?: number,
): number {
  const x = typeof xOrObjs === 'number' ? xOrObjs : zOrX;
  const z = typeof xOrObjs === 'number' ? zOrX : (zArg ?? 0);
  const h = sampleTerrainHeight(terrain, x, z);
  return terrain.waterLevel !== null && Number.isFinite(terrain.waterLevel) ? Math.max(h, terrain.waterLevel) : h;
}

export function sampleTerrainNormal(terrain: TerrainState, x: number, z: number): Vec3 {
  const eps = Math.max(0.5, terrain.size / Math.max(8, terrain.res));
  const nx = sampleTerrainHeight(terrain, x - eps, z) - sampleTerrainHeight(terrain, x + eps, z);
  const ny = 2 * eps;
  const nz = sampleTerrainHeight(terrain, x, z - eps) - sampleTerrainHeight(terrain, x, z + eps);
  const len = Math.hypot(nx, ny, nz) || 1;
  return { x: nx / len, y: ny / len, z: nz / len };
}

const PAINT_TO_CODE: Record<string, number> = {
  reset: 0, grass: 1, soil: 2, sand: 3, asphalt: 4, gravel: 5, snow: 6, mud: 7,
};

export function applyTerrainBrush(
  terrain: TerrainState,
  worldX: number,
  worldZ: number,
  brush: BrushSettings,
  dtOrTargetHeight?: number,
  targetHeightArg?: number,
): TerrainState {
  const targetHeight = targetHeightArg !== undefined ? targetHeightArg : dtOrTargetHeight;
  if (brush.tool === 'none') return terrain;
  const { size, res } = terrain;
  const half = size * 0.5;
  const heights = new Float32Array(terrain.heights);
  const paint = new Uint8Array(terrain.paint);
  const radius = Math.max(1, brush.radius), r2 = radius * radius;
  const strength = Math.max(0.05, Math.min(2, brush.strength));
  const flatY = targetHeight ?? sampleTerrainHeight(terrain, worldX, worldZ);
  let changed = false;

  for (let iz = 0; iz < res; iz++) {
    const z = -half + (iz / Math.max(1, res - 1)) * size;
    const dz = z - worldZ;
    if (Math.abs(dz) > radius) continue;
    for (let ix = 0; ix < res; ix++) {
      const x = -half + (ix / Math.max(1, res - 1)) * size;
      const dx = x - worldX, d2 = dx * dx + dz * dz;
      if (d2 > r2) continue;
      const falloff = Math.pow(1 - Math.sqrt(d2) / radius, 1.6);
      const idx = iz * res + ix;
      changed = true;
      if (brush.tool === 'raise') heights[idx] += falloff * strength * 1.4;
      else if (brush.tool === 'lower') heights[idx] -= falloff * strength * 1.4;
      else if (brush.tool === 'flatten') heights[idx] += (flatY - heights[idx]) * Math.min(1, falloff * strength * 0.55);
      else if (brush.tool === 'smooth') {
        let sum = heights[idx], cnt = 1;
        if (ix > 0) { sum += heights[idx - 1]; cnt++; }
        if (ix < res - 1) { sum += heights[idx + 1]; cnt++; }
        if (iz > 0) { sum += heights[idx - res]; cnt++; }
        if (iz < res - 1) { sum += heights[idx + res]; cnt++; }
        heights[idx] += (sum / cnt - heights[idx]) * Math.min(1, falloff * strength * 0.65);
      } else if (brush.tool === 'noise') heights[idx] += Math.sin(x * 0.35 + z * 0.27) * falloff * strength * 0.9;
      else if (brush.tool === 'paint' || brush.tool === 'road') {
        if (falloff > 0.15) paint[idx] = brush.tool === 'road' ? 4 : (PAINT_TO_CODE[brush.texture] ?? 1);
      } else if (brush.tool === 'water') heights[idx] -= falloff * strength * 1.2;
    }
  }
  if (!changed) return terrain;
  return {
    ...terrain, heights, paint,
    waterLevel: brush.tool === 'water' && terrain.waterLevel === null ? -0.5 : terrain.waterLevel,
    version: (terrain.version ?? 0) + 1,
  };
}

export function resizeTerrain(terrain: TerrainState, newSize: number, newRes: number): TerrainState {
  const heights = new Float32Array(newRes * newRes);
  const paint = new Uint8Array(newRes * newRes);
  const half = newSize * 0.5, oldHalf = terrain.size * 0.5;
  for (let iz = 0; iz < newRes; iz++) {
    const z = -half + (iz / Math.max(1, newRes - 1)) * newSize;
    for (let ix = 0; ix < newRes; ix++) {
      const x = -half + (ix / Math.max(1, newRes - 1)) * newSize;
      const idx = iz * newRes + ix;
      heights[idx] = sampleTerrainHeight(terrain, x, z);
      const ou = Math.max(0, Math.min(1, (x + oldHalf) / terrain.size)) * (terrain.res - 1);
      const ov = Math.max(0, Math.min(1, (z + oldHalf) / terrain.size)) * (terrain.res - 1);
      paint[idx] = terrain.paint[Math.round(ov) * terrain.res + Math.round(ou)] ?? 1;
    }
  }
  return { ...terrain, size: newSize, res: newRes, heights, paint, version: (terrain.version ?? 0) + 1 };
}
