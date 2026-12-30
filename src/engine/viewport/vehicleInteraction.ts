import type { BattleAgentState } from '../../sim/battle.ts';
import type { CarWashState } from '../../sim/carwash.ts';
import { sampleTerrainHeight, type VehicleDynState } from '../../sim/physics.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface VehicleInteractionDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  battleAgentMap: Map<string, BattleAgentState>;
  damageMap: Map<string, number>;
  fireStateMap: Map<string, VehicleFireState>;
  vehicleDirtMap: Map<string, number>;
  lastPaintedDirtMap: Map<string, number>;
  carWashStateMap: Map<string, CarWashState>;
  realisticVfx: RealisticVfxSystem;
  getClockElapsed: () => number;
  getActiveControlId: () => string | null;
  setActiveControlId: (id: string | null) => void;
  getDriverCharacterId: () => string | null;
  setDriverCharacterId: (id: string | null) => void;
  setBoardedVehicleId: (id: string | null) => void;
  getProps: () => SimulatorViewportProps;
}

export interface VehicleInteractionHandle {
  switchActiveVehicle: (targetId: string) => void;
  enterOrExitVehicle: () => void;
  toggleTrailerHitch: () => void;
  repairActiveVehicle: () => void;
}

export function createVehicleInteraction(
  deps: VehicleInteractionDeps,
): VehicleInteractionHandle {
  const {
    rigMap, dynMap, battleAgentMap, damageMap, fireStateMap,
    vehicleDirtMap, lastPaintedDirtMap, carWashStateMap, realisticVfx,
    getClockElapsed, getActiveControlId, setActiveControlId,
    getDriverCharacterId, setDriverCharacterId, setBoardedVehicleId, getProps,
  } = deps;

  const switchActiveVehicle = (targetId: string) => {
    const entry = rigMap.get(targetId);
    if (!entry) return;
    setActiveControlId(targetId);
    const props = getProps();
    props.onFocusedObjectChange?.(entry.meta);
    props.onToast(`Mengemudikan: ${entry.meta.name}`);
  };

  const enterOrExitVehicle = () => {
    const activeId = getActiveControlId();
    const active = activeId ? rigMap.get(activeId) : null;
    if (!active) return;
    const props = getProps();
    const clockElapsed = getClockElapsed();

    if (active.meta.interaction === 'character') {
      let bestId: string | null = null;
      let bestDist = 7.5;
      rigMap.forEach((cand, id) => {
        if (cand.meta.interaction === 'vehicle' || cand.meta.interaction === 'aircraft') {
          const dist = cand.rig.root.position.distanceTo(active.rig.root.position);
          if (dist < bestDist) {
            bestDist = dist;
            bestId = id;
          }
        }
      });
      if (bestId) {
        const vehEntry = rigMap.get(bestId);
        setDriverCharacterId(active.meta.id);
        setBoardedVehicleId(bestId);
        active.rig.root.visible = false;
        active.shadowDisc.visible = false;
        setActiveControlId(bestId);
        if (props.battleSettings?.active) {
          const existingBag = battleAgentMap.get(bestId);
          if (!existingBag) {
            battleAgentMap.set(bestId, {
              targetId: null,
              patrolX: vehEntry?.rig.root.position.x ?? 0,
              patrolZ: vehEntry?.rig.root.position.z ?? 0,
              strafeDir: 1,
              retargetAt: clockElapsed,
              lastShotAt: clockElapsed - 2,
              strafeSwitchAt: clockElapsed + 2,
              hp: 1.0,
              respawnAt: null,
            });
          } else if (existingBag.respawnAt !== null) {
            existingBag.hp = 1.0;
            existingBag.respawnAt = null;
          }
        }
        if (vehEntry) props.onFocusedObjectChange?.(vehEntry.meta);
        props.onToast(`Entered ${vehEntry?.meta.name ?? 'vehicle'}`);
      } else {
        props.onToast('Move closer to a vehicle (< 7.5m) to enter.');
      }
      return;
    }

    const driverId = getDriverCharacterId();
    let charEntry = driverId ? rigMap.get(driverId) : undefined;
    if (!charEntry) {
      for (const v of rigMap.values()) {
        if (v.meta.interaction === 'character') {
          charEntry = v;
          break;
        }
      }
    }
    if (charEntry) {
      const p = active.rig.root.position;
      const sideX = Math.cos(active.rig.root.rotation.y) * 2.8;
      const sideZ = -Math.sin(active.rig.root.rotation.y) * 2.8;
      const ex = p.x + sideX;
      const ez = p.z + sideZ;
      const ey = sampleTerrainHeight(props.terrain, ex, ez);
      charEntry.rig.root.position.set(ex, ey, ez);
      charEntry.rig.root.visible = true;
      charEntry.shadowDisc.visible = true;
      const ds = dynMap.get(charEntry.meta.id);
      if (ds) ds.position = { x: ex, y: ey, z: ez };
      setActiveControlId(charEntry.meta.id);
      setDriverCharacterId(null);
      setBoardedVehicleId(null);
      props.onFocusedObjectChange?.(charEntry.meta);
      props.onToast(`Exited ${active.meta.name}`);
    } else {
      props.onToast('Add a character in the KARAKTER tab to exit vehicles.');
    }
  };

  const toggleTrailerHitch = () => {
    const activeId = getActiveControlId();
    const active = activeId ? rigMap.get(activeId) : null;
    if (!active || active.meta.interaction !== 'vehicle') return;
    const props = getProps();
    let hitchedEntry: { meta: SceneObject } | null = null;
    rigMap.forEach((v) => {
      if (v.meta.interaction === 'trailer' && v.meta.hitchedToId === active.meta.id) {
        hitchedEntry = v;
      }
    });
    if (hitchedEntry) {
      (hitchedEntry as { meta: SceneObject }).meta.hitchedToId = null;
      props.onToast('Trailer dilepas.');
      return;
    }
    let best: { meta: SceneObject } | null = null;
    let bestDist = 9.0;
    rigMap.forEach((v) => {
      if (v.meta.interaction === 'trailer' && !v.meta.hitchedToId) {
        const dist = v.rig.root.position.distanceTo(active.rig.root.position);
        if (dist < bestDist) {
          bestDist = dist;
          best = v;
        }
      }
    });
    if (best) {
      (best as { meta: SceneObject }).meta.hitchedToId = active.meta.id;
      props.onToast(`Trailer tersambung ke ${active.meta.name}`);
    } else {
      props.onToast('Tidak ada trailer di dekat kendaraan.');
    }
  };

  const repairActiveVehicle = () => {
    const props = getProps();
    const targetId = getActiveControlId() ?? props.selectedId;
    if (!targetId) return;
    const entry = rigMap.get(targetId);
    if (!entry) return;
    damageMap.delete(targetId);
    fireStateMap.delete(targetId);
    vehicleDirtMap.delete(targetId);
    lastPaintedDirtMap.delete(targetId);
    carWashStateMap.delete(targetId);
    entry.rig.bodyGroup.scale.set(1, 1, 1);
    entry.rig.bodyGroup.rotation.set(0, 0, 0);
    updateRigColor(entry.rig, entry.meta.color);
    const bag = battleAgentMap.get(targetId);
    if (bag && bag.respawnAt === null) bag.hp = 1.0;
    realisticVfx.emitMist(entry.rig.root.position, '#bae6fd', 6, 1.15);
    props.audioEngine.playPop();
    props.onToast(`${entry.meta.name} diperbaiki 100%!`);
  };

  return {
    switchActiveVehicle,
    enterOrExitVehicle,
    toggleTrailerHitch,
    repairActiveVehicle,
  };
}
