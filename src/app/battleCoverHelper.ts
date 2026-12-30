import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import { sampleTerrainHeight } from '../sim/physics.ts';
import { computeArenaCoverLayout } from '../sim/battle.ts';
import type { SceneObject, TerrainState } from '../sim/types.ts';

export function buildArenaCoverObjectsPure(
  targetTerrain: TerrainState,
  anchor: { x: number; z: number },
  arenaLimit: number,
  seed: number,
): SceneObject[] {
  const specs = computeArenaCoverLayout(anchor, arenaLimit, seed);
  const props: SceneObject[] = [];
  specs.forEach((sp, i) => {
    const gy = sampleTerrainHeight(targetTerrain, sp.x, sp.z);
    const created = createSceneObjectFromCatalog(
      sp.kind === 'barrier' ? 'barrier' : 'crate',
      { x: sp.x, y: gy, z: sp.z },
    );
    if (!created) return;
    props.push({
      ...created,
      id: `bprop_${sp.kind}_${Date.now().toString(36)}_${i}`,
      name: sp.kind === 'barrier' ? `Cover ${i + 1}` : `Tong Peledak ${i + 1}`,
      rotationY: sp.rotationY,
      color: sp.kind === 'barrier' ? '#94a3b8' : '#dc2626',
      isBattleProp: true,
      isExplosiveBarrel: sp.kind === 'barrel',
      isArenaCover: sp.kind === 'barrier',
    });
  });
  return props;
}
