import {
  sampleTerrainHeight,
  sampleTerrainNormal,
  stepTrailerHitch,
  type VehicleDynState,
} from '../../sim/physics.ts';
import {
  stepVehicleChassis,
  type VehicleChassisState,
} from '../../sim/vehicleDynamics.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface TrailerAndPromptsDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  hashPhaseSeed: (id: string) => number;
  getChassisState: (id: string) => VehicleChassisState;
}

export interface TrailerAndPromptsResult {
  canEnterName: string | null;
  canExitName: string | null;
  canHitch: boolean;
  isHitched: boolean;
}

export function stepTrailersAndPrompts(
  deps: TrailerAndPromptsDeps,
  cur: SimulatorViewportProps,
  activeEntry: SceneRigEntry,
  isCharacter: boolean,
  isVehicle: boolean,
  isAircraft: boolean,
  driverCharacterId: string | null,
  dt: number,
  clockElapsed: number,
): TrailerAndPromptsResult {
  let isHitched = false;
  let canEnterName: string | null = null;
  let canExitName: string | null = null;
  let canHitch = false;

  deps.rigMap.forEach((tEntry, tid) => {
    if (tEntry.meta.interaction !== 'trailer' || typeof tEntry.meta.hitchedToId !== 'string' || !tEntry.meta.hitchedToId) return;
    const parent = deps.rigMap.get(tEntry.meta.hitchedToId);
    if (!parent) return;
    if (parent.meta.id === activeEntry.meta.id) isHitched = true;
    const gy = sampleTerrainHeight(cur.terrain, tEntry.rig.root.position.x, tEntry.rig.root.position.z);
    const nextT = stepTrailerHitch(
      parent.rig.root.position,
      parent.rig.root.rotation.y,
      parent.meta.halfExtents.z * parent.meta.scale,
      tEntry.rig.root.position,
      tEntry.rig.root.rotation.y,
      tEntry.meta.halfExtents.z * tEntry.meta.scale,
      gy,
    );
    tEntry.rig.root.position.set(nextT.position.x, gy, nextT.position.z);
    tEntry.rig.root.rotation.y = nextT.rotationY;
    tEntry.shadowDisc.position.set(nextT.position.x, gy + 0.04, nextT.position.z);
    const dsP = deps.dynMap.get(parent.meta.id);
    const tCh = stepVehicleChassis(deps.getChassisState(tid), {
      assetId: tEntry.meta.assetId,
      speed: dsP ? dsP.speed : 0,
      yaw: nextT.rotationY,
      groundY: gy,
      normal: sampleTerrainNormal(cur.terrain, nextT.position.x, nextT.position.z),
      targetSteer: 0,
      clockSec: clockElapsed,
      dt,
      phaseSeed: deps.hashPhaseSeed(tid),
    });
    tEntry.rig.bodyGroup.rotation.set(tCh.pitch, 0, tCh.roll);
    tEntry.rig.bodyGroup.position.y = tCh.bodyOffsetY;
    tEntry.rig.wheels.forEach((w) => { w.rotation.x = -tCh.wheelAngle; });
    const dsT = deps.dynMap.get(tid);
    if (dsT) {
      dsT.position = { ...nextT.position };
      dsT.rotationY = nextT.rotationY;
    }
    if (cur.mode === 'play' && !cur.runSettings.paused && dsP && Math.abs(dsP.speed) > 0.8) {
      cur.audioEngine.playTrailerRattle(tEntry.meta.assetId, Math.abs(dsP.speed));
    }
  });

  if (isCharacter) {
    let bestDist = 7.5;
    deps.rigMap.forEach((c) => {
      if (c.rig.root.visible && (c.meta.interaction === 'vehicle' || c.meta.interaction === 'aircraft')) {
        const dist = c.rig.root.position.distanceTo(activeEntry.rig.root.position);
        if (dist < bestDist) {
          bestDist = dist;
          canEnterName = c.meta.name;
        }
      }
    });
  } else if (isVehicle || isAircraft) {
    if (driverCharacterId) canExitName = activeEntry.meta.name;
    if (isVehicle) {
      deps.rigMap.forEach((c) => {
        if (c.meta.interaction === 'trailer' && !c.meta.hitchedToId) {
          if (c.rig.root.position.distanceTo(activeEntry.rig.root.position) < 9.0) canHitch = true;
        }
      });
    }
  }

  return { canEnterName, canExitName, canHitch, isHitched };
}
