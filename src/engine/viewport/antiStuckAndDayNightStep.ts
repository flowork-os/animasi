import * as THREE from 'three';
import type { VehicleDynState } from '../../sim/physics.ts';
import { computeDayNightPhase, isObjectStuckOrOutOfBounds } from '../../sim/pluggable.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface AntiStuckAndDayNightDeps {
  scene: THREE.Scene;
  sun: THREE.DirectionalLight;
  hemi: THREE.HemisphereLight;
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  stuckTimerMap: Map<string, number>;
  runDistMap: Map<string, number>;
  paintTunnelStateMap?: Map<string, unknown>;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export function stepAntiStuckAndDayNight(
  deps: AntiStuckAndDayNightDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
): void {
  const live = cur.liveSettings;
  if (live?.antiStuck) {
    deps.rigMap.forEach((entry, id) => {
      if (entry.meta.interaction !== 'vehicle' && entry.meta.interaction !== 'character') return;
      const ds = deps.dynMap.get(id);
      const speed = ds?.speed ?? 0;
      let inPaintBooth = false;
      if (deps.paintTunnelStateMap && deps.paintTunnelStateMap.size > 0) {
        for (const bkey of deps.paintTunnelStateMap.keys()) {
          if (bkey.startsWith(`${id}:`)) { inPaintBooth = true; break; }
        }
      }
      const isMovingRun = cur.runSettings.active && !cur.runSettings.paused && entry.meta.waypoints.length >= 2 && !inPaintBooth;
      const stuckNext = isMovingRun && Math.abs(speed) < 0.15 ? (deps.stuckTimerMap.get(id) ?? 0) + dt : 0;
      deps.stuckTimerMap.set(id, stuckNext);
      if (isObjectStuckOrOutOfBounds(entry.rig.root.position, speed, stuckNext, boundsHalf)) {
        const target = entry.meta.waypoints[0] ?? entry.meta.position;
        const safeX = Number.isFinite(target.x) ? Math.max(-boundsHalf + 4, Math.min(boundsHalf - 4, target.x)) : 0;
        const safeZ = Number.isFinite(target.z) ? Math.max(-boundsHalf + 4, Math.min(boundsHalf - 4, target.z)) : 0;
        const gy = deps.sampleWorldGround(cur.terrain, objs, safeX, safeZ);
        entry.rig.root.position.set(safeX, gy, safeZ);
        entry.shadowDisc.position.set(safeX, gy + 0.04, safeZ);
        if (ds) {
          ds.position = { x: safeX, y: gy, z: safeZ };
          ds.speed = 0;
        }
        deps.runDistMap.set(id, 0);
        deps.stuckTimerMap.set(id, 0);
      }
    });
  }

  if (live?.autoDayNight) {
    const dn = computeDayNightPhase(clockElapsed, live.dayCycleMin);
    const az = THREE.MathUtils.degToRad(dn.sunAzimuth);
    const el = THREE.MathUtils.degToRad(dn.sunElevation);
    const r = 75;
    deps.sun.position.set(Math.cos(el) * Math.sin(az) * r, Math.sin(el) * r, Math.cos(el) * Math.cos(az) * r);
    deps.sun.intensity = dn.sunIntensity;
    deps.scene.background = new THREE.Color(dn.skyMixHex);
    deps.scene.fog = new THREE.Fog(dn.skyMixHex, Math.max(40, cur.visual.fogDistance * 0.42), cur.visual.fogDistance);
    deps.hemi.intensity = 0.48 + (1 - dn.nightFactor) * 0.42;
    const lampGlow = dn.nightFactor > 0.35 ? 2.5 : 0.2;
    deps.rigMap.forEach(({ rig }) => {
      rig.lampBulbMeshes.forEach((b) => { (b.material as THREE.MeshStandardMaterial).emissiveIntensity = lampGlow; });
      if (dn.nightFactor > 0.45) {
        rig.headlightMeshes.forEach((h) => { (h.material as THREE.MeshStandardMaterial).emissiveIntensity = 2.4; });
      }
    });
  }
}
