import * as THREE from 'three';
import {
  applyDirtToColorHex,
  stepCarWashCycle,
  stepVehicleDirt,
  type CarWashState,
} from '../../sim/carwash.ts';
import type { VehicleDynState } from '../../sim/physics.ts';
import type { VehicleFireState } from '../../sim/traffic.ts';
import type { SceneObject } from '../../sim/types.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { RealisticVfxSystem } from '../realisticFx.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface FacilityEntry {
  id: string;
  entry: { rig: ModelRig; meta: SceneObject };
}

export interface MudAndCarWashState {
  lastWashFxAt: number;
  lastMudSplashAt: number;
  lastWashSoundAt: number;
  anyWaterJetActive: boolean;
}

export interface MudAndCarWashDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  brokenSet: Set<string>;
  damageMap: Map<string, number>;
  fireStateMap: Map<string, VehicleFireState>;
  carWashStateMap: Map<string, CarWashState>;
  vehicleDirtMap: Map<string, number>;
  lastPaintedDirtMap: Map<string, number>;
  activeWashBayIds: Set<string>;
  squashMap: Map<string, number>;
  realisticVfx: RealisticVfxSystem;
}

export function stepMudAndCarWash(
  deps: MudAndCarWashDeps,
  state: MudAndCarWashState,
  cur: SimulatorViewportProps,
  mudPuddles: FacilityEntry[],
  washBays: FacilityEntry[],
  dt: number,
  clockElapsed: number,
): void {
  if (mudPuddles.length === 0 && washBays.length === 0 && deps.carWashStateMap.size === 0) return;

  let emittedMudThisFrame = false;
  const shouldEmitWashFx = clockElapsed - state.lastWashFxAt > 0.085;
  let emittedWashFx = false;

  deps.rigMap.forEach((entry, vid) => {
    if (entry.meta.interaction !== 'vehicle' || !entry.rig.root.visible || deps.brokenSet.has(vid)) return;
    const vPos = entry.rig.root.position;
    const vYaw = entry.rig.root.rotation.y;
    const vScale = entry.meta.scale;
    const speedAbs = Math.abs(deps.dynMap.get(vid)?.speed ?? 0);

    let onMud = false;
    for (const mp of mudPuddles) {
      const ms = mp.entry.meta.scale;
      const dx = vPos.x - mp.entry.rig.root.position.x;
      const dz = vPos.z - mp.entry.rig.root.position.z;
      const yaw = mp.entry.rig.root.rotation.y;
      const c = Math.cos(-yaw);
      const sn = Math.sin(-yaw);
      const lx = dx * c - dz * sn;
      const lz = dx * sn + dz * c;
      if (Math.abs(lx) < 5.1 * ms && Math.abs(lz) < 7.8 * ms && Math.abs(vPos.y - mp.entry.rig.root.position.y) < 3.2) {
        onMud = true;
        break;
      }
    }

    let curDirt = deps.vehicleDirtMap.get(vid) ?? 0;
    if (onMud) {
      const nextDirt = stepVehicleDirt(curDirt, true, speedAbs, dt);
      curDirt = nextDirt;
      deps.vehicleDirtMap.set(vid, nextDirt);
      const prevPainted = deps.lastPaintedDirtMap.get(vid) ?? 0;
      if (Math.abs(nextDirt - prevPainted) > 0.03 || (nextDirt >= 0.98 && prevPainted < 0.98)) {
        deps.lastPaintedDirtMap.set(vid, nextDirt);
        updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, nextDirt));
      }
      if (speedAbs > 1.0 && !emittedMudThisFrame && clockElapsed - state.lastMudSplashAt > 0.085) {
        emittedMudThisFrame = true;
        state.lastMudSplashAt = clockElapsed;
        const rearOff = entry.meta.halfExtents.z * 0.65 * vScale;
        const sideOff = entry.meta.halfExtents.x * 0.72 * vScale;
        const backX = vPos.x + Math.sin(vYaw) * rearOff;
        const backZ = vPos.z + Math.cos(vYaw) * rearOff;
        const perpX = Math.cos(vYaw) * sideOff;
        const perpZ = -Math.sin(vYaw) * sideOff;
        deps.realisticVfx.emitMist(new THREE.Vector3(backX - perpX, vPos.y + 0.35, backZ - perpZ), '#5c4028', 2, 0.85);
        deps.realisticVfx.emitMist(new THREE.Vector3(backX + perpX, vPos.y + 0.35, backZ + perpZ), '#3b2816', 2, 0.75);
        if (speedAbs > 4.0 && clockElapsed - state.lastWashSoundAt > 0.42) {
          state.lastWashSoundAt = clockElapsed;
          cur.audioEngine.playWaterSpray();
        }
      }
    }

    let hitWash: FacilityEntry | null = null;
    for (const wb of washBays) {
      const ws = wb.entry.meta.scale;
      const d = Math.hypot(vPos.x - wb.entry.rig.root.position.x, vPos.z - wb.entry.rig.root.position.z);
      if (d < 5.3 * ws && Math.abs(vPos.y - wb.entry.rig.root.position.y) < 4.5) {
        hitWash = wb;
        break;
      }
    }

    const prevWash = deps.carWashStateMap.get(vid);
    const activeWashId = hitWash?.id ?? prevWash?.washId ?? null;
    const prevDamage = deps.damageMap.get(vid) ?? 0;
    const fireInfo = deps.fireStateMap.get(vid);
    const isBurningOrSmoking = Boolean(fireInfo && fireInfo.stage !== 'intact') || prevDamage >= 0.28;
    if (!hitWash && (!prevWash || prevWash.phase === 'idle')) return;

    const res = stepCarWashCycle({
      prev: prevWash,
      insideWash: Boolean(hitWash),
      washId: activeWashId,
      currentDirt: curDirt,
      currentDamage: prevDamage,
      isBurningOrSmoking,
      clockSec: clockElapsed,
      dt,
    });
    deps.carWashStateMap.set(vid, res.next);
    deps.vehicleDirtMap.set(vid, res.nextDirt);
    if (activeWashId && res.next.phase !== 'idle') deps.activeWashBayIds.add(activeWashId);

    if (res.extinguishFire) {
      if (fireInfo) {
        if (res.nextDamage < 0.28) deps.fireStateMap.delete(vid);
        else { fireInfo.damage = res.nextDamage; fireInfo.stage = 'smoking'; }
      }
      if (res.nextDamage <= 0.01) deps.damageMap.delete(vid);
      else deps.damageMap.set(vid, res.nextDamage);
    }

    const prevPainted = deps.lastPaintedDirtMap.get(vid) ?? 0;
    if (res.justFinishedClean || Math.abs(res.nextDirt - prevPainted) > 0.025) {
      deps.lastPaintedDirtMap.set(vid, res.nextDirt);
      updateRigColor(entry.rig, applyDirtToColorHex(entry.meta.color, res.nextDirt));
    }

    const bayEntry = hitWash?.entry ?? (activeWashId ? deps.rigMap.get(activeWashId) : undefined);
    if (res.justStartedSoap) {
      deps.squashMap.set(vid, 0.35);
      cur.audioEngine.playFoamWashBubbles();
    }

    if (shouldEmitWashFx && (res.emitFoam || res.emitWaterSpray)) {
      emittedWashFx = true;
      const carTop = new THREE.Vector3(vPos.x, vPos.y + 1.8 * vScale, vPos.z);
      if (res.emitFoam) {
        deps.realisticVfx.emitSmoke(carTop, '#f8fafc', 3, 1.15, 0.72);
        deps.realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.1 * vScale, vPos.z), '#e0f2fe', 3, 1.15);
      }
      if (res.emitWaterSpray && bayEntry) {
        const bw = bayEntry.rig.root.position;
        const byaw = bayEntry.rig.root.rotation.y;
        const bs = bayEntry.meta.scale;
        const rx = Math.cos(byaw) * 3.65 * bs;
        const rz = -Math.sin(byaw) * 3.65 * bs;
        const leftNoz = new THREE.Vector3(bw.x - rx, bw.y + 2.4 * bs, bw.z - rz);
        const rightNoz = new THREE.Vector3(bw.x + rx, bw.y + 2.4 * bs, bw.z + rz);
        deps.realisticVfx.emitMist(leftNoz.clone().lerp(carTop, 0.52), '#e0f2fe', 3, 1.25);
        deps.realisticVfx.emitMist(rightNoz.clone().lerp(carTop, 0.52), '#e0f2fe', 3, 1.25);
        deps.realisticVfx.emitMist(carTop, '#bae6fd', 2, 1.2);
        if (res.next.hadFireOrSmoke || isBurningOrSmoking) {
          deps.realisticVfx.emitSmoke(carTop, '#e2e8f0', 3, 1.35, 0.58);
        }
        if (!state.anyWaterJetActive) {
          state.anyWaterJetActive = true;
          deps.realisticVfx.updateWaterJet(leftNoz, carTop, clockElapsed);
        }
        if (clockElapsed - state.lastWashSoundAt > 0.22) {
          state.lastWashSoundAt = clockElapsed;
          cur.audioEngine.playWaterSpray();
        }
      }
    }

    if (res.justFinishedClean) {
      deps.fireStateMap.delete(vid);
      deps.damageMap.delete(vid);
      deps.vehicleDirtMap.delete(vid);
      deps.lastPaintedDirtMap.set(vid, 0);
      entry.rig.bodyGroup.scale.set(1, 1, 1);
      entry.rig.bodyGroup.rotation.set(0, 0, 0);
      updateRigColor(entry.rig, entry.meta.color);
      deps.realisticVfx.emitMist(new THREE.Vector3(vPos.x, vPos.y + 1.6, vPos.z), '#bae6fd', 8, 1.3);
      if (res.justExtinguished) {
        deps.realisticVfx.emitSmoke(new THREE.Vector3(vPos.x, vPos.y + 1.8, vPos.z), '#f8fafc', 8, 1.45, 0.6);
        cur.onPlaygroundEvent?.('BERSIH', 'API PADAM & BERSIH!', '#38bdf8');
      } else {
        cur.onPlaygroundEvent?.('BERSIH', 'MOBIL BERSIH!', '#38bdf8');
      }
    }
  });

  if (emittedWashFx) state.lastWashFxAt = clockElapsed;
}
