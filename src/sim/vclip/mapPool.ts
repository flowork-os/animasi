import { MAP_IDS, MAP_MANIFESTS } from '../../maps/registry.generated.ts';

/**
 * Maps that remain intact in `src/maps/` for other modes, but are excluded
 * from VClip Studio's universal cinematic random pool (`kind: "kids"`, dino, ramp).
 */
export const VCLIP_EXCLUDED_MAP_IDS: ReadonlySet<string> = new Set([
  'parade_warna',
  'tanjakan_bola',
  'kebun_traktor',
  'pantai_pesawat',
  'taman_dino',
  'mega_ramp',
]);

export function isVClipUniversalMap(mapId: string): boolean {
  const id = (mapId || '').trim();
  if (!id) return false;
  if (VCLIP_EXCLUDED_MAP_IDS.has(id)) return false;
  const manifest = MAP_MANIFESTS[id];
  if (!manifest) return false;
  if (manifest.kind === 'kids') return false;
  return true;
}

export function getVClipUniversalMapIds(): readonly string[] {
  return MAP_IDS.filter((id) => isVClipUniversalMap(id));
}

export function getVClipMapTerrainSize(mapId: string): number {
  return MAP_MANIFESTS[mapId]?.terrainSize ?? 240;
}

export function isSeaVClipMap(mapId: string): boolean {
  return mapId === 'laut' || mapId === 'pesisir' || mapId === 'pelabuhan_kontainer' || mapId === 'tebing_laut' || mapId === 'teluk_aurora';
}
