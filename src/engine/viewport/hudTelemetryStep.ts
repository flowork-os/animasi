import { normalizeAngleDeg, type VehicleDynState } from '../../sim/physics.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import {
  getWeaponCooldownRatio,
  getWeaponForObject,
  WEAPON_HOTKEY,
} from '../../sim/weapons.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface HudTelemetryDeps {
  dynMap: Map<string, VehicleDynState>;
  brokenSet: Set<string>;
  damageMap: Map<string, number>;
  vehicleDirtMap: Map<string, number>;
  weaponCooldownMap: Map<string, number>;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export interface HudTelemetryInput {
  activeEntry: SceneRigEntry | null | undefined;
  canEnterName: string | null;
  canExitName: string | null;
  driverCharacterId: string | null;
  canHitch: boolean;
  isHitched: boolean;
  gateCount: number;
  currentFps: number;
  clockElapsed: number;
}

export function emitHudTelemetry(
  deps: HudTelemetryDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  input: HudTelemetryInput,
): void {
  const { activeEntry } = input;
  const actDyn = activeEntry ? deps.dynMap.get(activeEntry.meta.id) : undefined;
  const speedMs = actDyn?.speed ?? 0;
  const groundH = activeEntry
    ? deps.sampleWorldGround(cur.terrain, objs, activeEntry.rig.root.position.x, activeEntry.rig.root.position.z)
    : 0;
  const alt = activeEntry ? Math.max(0, activeEntry.rig.root.position.y - groundH) : 0;
  const destructibleTotal = objs.filter((o) => o.interaction === 'destructible').length;

  cur.onTelemetry({
    speedKmh: Math.round(Math.abs(speedMs) * 3.6),
    altitudeM: Math.round(alt),
    gear: speedMs < -0.5 ? 'R' : Math.abs(speedMs) < 0.3 ? 'N' : `${Math.min(6, Math.max(1, Math.ceil(Math.abs(speedMs) / 6)))}`,
    headingDeg: normalizeAngleDeg(-(activeEntry?.rig.root.rotation.y ?? 0)),
    activeObjectName: activeEntry?.meta.name ?? '-',
    activeCategory: activeEntry?.meta.category ?? 'none',
    isAircraft: activeEntry?.meta.interaction === 'aircraft',
    isCharacter: activeEntry?.meta.interaction === 'character',
    isVehicle: activeEntry?.meta.interaction === 'vehicle',
    canEnterVehicle: input.canEnterName,
    canExitVehicle: input.canExitName,
    isRidingVehicle: Boolean(input.driverCharacterId),
    canHitchTrailer: input.canHitch,
    isHitched: input.isHitched,
    hoverActive: cur.hoverActive,
    lightMode: cur.lightMode,
    turnSignal: cur.turnSignal,
    brokenCount: deps.brokenSet.size,
    destructibleTotal,
    gateCount: input.gateCount,
    damagePct: Math.round(((activeEntry ? deps.damageMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
    dirtPct: Math.round(((activeEntry ? deps.vehicleDirtMap.get(activeEntry.meta.id) : 0) ?? 0) * 100),
    playerPos: activeEntry
      ? { x: activeEntry.rig.root.position.x, y: activeEntry.rig.root.position.y, z: activeEntry.rig.root.position.z }
      : { x: 0, y: 0, z: 0 },
    playerRotY: activeEntry?.rig.root.rotation.y ?? 0,
    fps: input.currentFps,
    activeAssetId: activeEntry?.meta.assetId,
    activeWeaponId: activeEntry ? getWeaponForObject(activeEntry.meta).weaponId : undefined,
    activeWeaponName: activeEntry ? getWeaponForObject(activeEntry.meta).weaponName : undefined,
    activeWeaponKey: WEAPON_HOTKEY,
    activeWeaponReadyPct: activeEntry
      ? Math.round(
          getWeaponCooldownRatio(
            deps.weaponCooldownMap.get(activeEntry.meta.id) ?? -99,
            input.clockElapsed,
            getWeaponForObject(activeEntry.meta),
          ) * 100,
        )
      : 100,
    activeWeaponColor: activeEntry ? getWeaponForObject(activeEntry.meta).color : undefined,
  });
}
