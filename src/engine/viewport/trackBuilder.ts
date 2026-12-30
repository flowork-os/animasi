import * as THREE from 'three';
import { sampleTerrainHeight } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';

export interface RebuildTracksDeps {
  tracksGroup: THREE.Group;
  terrain: TerrainState;
  loop: boolean;
  getWaypointNumberTex: (num: number, isStart: boolean) => THREE.CanvasTexture;
}

export function rebuildTracksGroup(
  deps: RebuildTracksDeps,
  objs: SceneObject[],
  selectedId: string | null,
): void {
  const { tracksGroup, terrain, loop, getWaypointNumberTex } = deps;
  const disposedGeos = new Set<THREE.BufferGeometry>();
  const disposedMats = new Set<THREE.Material>();

  while (tracksGroup.children.length > 0) {
    const child = tracksGroup.children.pop()!;
    const obj3 = child as THREE.Mesh | THREE.Line;
    if (obj3.geometry && !disposedGeos.has(obj3.geometry)) {
      disposedGeos.add(obj3.geometry);
      obj3.geometry.dispose();
    }
    const mat = obj3.material;
    if (Array.isArray(mat)) {
      mat.forEach((m) => {
        if (!disposedMats.has(m)) {
          disposedMats.add(m);
          m.dispose();
        }
      });
    } else if (mat && !disposedMats.has(mat)) {
      disposedMats.add(mat);
      mat.dispose();
    }
    tracksGroup.remove(child);
  }

  for (const obj of objs) {
    if (obj.waypoints.length < 1) continue;
    const isSel = obj.id === selectedId;
    const pts = obj.waypoints.map(
      (w) => new THREE.Vector3(w.x, sampleTerrainHeight(terrain, w.x, w.z) + 0.35, w.z),
    );
    if (pts.length >= 2) {
      const lineGeo = new THREE.BufferGeometry().setFromPoints(
        loop && pts.length >= 2 ? [...pts, pts[0]] : pts,
      );
      const lineMat = new THREE.LineBasicMaterial({
        color: isSel ? '#f59e0b' : '#10b981',
        linewidth: 2,
      });
      tracksGroup.add(new THREE.Line(lineGeo, lineMat));
    }

    const nodeGeo = new THREE.CylinderGeometry(0.55, 0.55, 0.14, 14);
    pts.forEach((p, idx) => {
      const isStart = idx === 0;
      const nodeMat = new THREE.MeshBasicMaterial({
        color: isStart ? '#10b981' : isSel ? '#fbbf24' : '#34d399',
      });
      const m = new THREE.Mesh(nodeGeo, nodeMat);
      m.position.copy(p);
      if (isStart) m.scale.set(1.35, 1.4, 1.35);
      tracksGroup.add(m);

      const spriteMat = new THREE.SpriteMaterial({
        map: getWaypointNumberTex(idx + 1, isStart),
        depthTest: false,
      });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.position.set(p.x, p.y + 1.85, p.z);
      sprite.scale.set(1.45, 1.45, 1);
      sprite.renderOrder = 20;
      tracksGroup.add(sprite);
    });
  }
}
