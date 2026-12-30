import {
  computeMonsterStompPose,
  shouldAutoTrafficMoveActor,
} from '../../sim/actorModes.ts';
import { isHeroCharacter, isMonsterAsset, isNinjaAsset } from '../../sim/battle.ts';
import { computeBoatMotion } from '../../sim/craftMotion.ts';
import { nudgeOutsideSpellingCorridor } from '../../sim/livingWorld.ts';
import { sampleTerrainNormal, type VehicleDynState } from '../../sim/physics.ts';
import {
  findNearestBurningTarget,
  findNearestDamagedTarget,
  getEmergencyRole,
  type EmergencyCandidate,
} from '../../sim/realism.ts';
import { isPointInSpellingCorridor, type SpellingLayout } from '../../sim/spelling.ts';
import {
  computeTrafficSeparation,
  getVehicleRole,
  pickTrafficTarget,
  stepAutonomousTrafficPose,
  type TrafficAgentState,
  type TrafficNeighbor,
  type VehicleFireState,
} from '../../sim/traffic.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import {
  resolveVehicleProfile,
  stepVehicleChassis,
  type VehicleChassisState,
} from '../../sim/vehicleDynamics.ts';
import type { ModelRig } from '../models.ts';
import type { SceneRigEntry } from './objectSync.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface TrafficMoveDeps {
  rigMap: Map<string, SceneRigEntry>;
  dynMap: Map<string, VehicleDynState>;
  trafficAgentMap: Map<string, TrafficAgentState>;
  fireStateMap: Map<string, VehicleFireState>;
  damageMap: Map<string, number>;
  spellingHiddenIds: Set<string>;
  waterMesh: { visible: boolean };
  hashPhaseSeed: (id: string) => number;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
  getChassisState: (id: string) => VehicleChassisState;
  animateRobloxWalkPose: (rig: ModelRig, id: string, speed: number, holding: boolean, isNinja: boolean) => void;
  onTrafficEntryMoved?: (entry: SceneRigEntry, id: string, prevDyn: VehicleDynState, speed: number) => void;
}

export function stepAutonomousTrafficMove(
  deps: TrafficMoveDeps,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  spellingActiveNow: boolean,
  spellingLayout: SpellingLayout | null,
  spellingFocusEntry: { rig: ModelRig; meta: SceneObject } | null | undefined,
  activeControlId: string | null,
  activeBiomeWaterBaseY: number,
  lastCrashSpot: { x: number; z: number; at: number } | null,
  boundsHalf: number,
  dt: number,
  clockElapsed: number,
): void {
  const wideBattleActive = !spellingActiveNow && Boolean(cur.battleSettings?.active);
  const arenaLimit = Math.max(wideBattleActive ? 98 : 84, boundsHalf - 14);
  const spellingRunnerId = spellingActiveNow ? spellingFocusEntry?.meta.id ?? null : null;
  const autoTrafficCtx = {
    battleActive: wideBattleActive,
    runActive: spellingActiveNow ? false : cur.runSettings.active,
    isPlayMode: spellingActiveNow ? false : cur.mode === 'play',
    activeControlId: spellingActiveNow ? spellingRunnerId : activeControlId,
  };
  const eligibleEntries = Array.from(deps.rigMap.entries()).filter(
    ([eid, e]) =>
      eid !== spellingRunnerId &&
      !deps.spellingHiddenIds.has(eid) &&
      shouldAutoTrafficMoveActor(e.meta, { ...autoTrafficCtx, isMainVehicle: e.meta.isMainVehicle }),
  );
  const totalEligible = eligibleEntries.length;
  const trafficNeighbors: TrafficNeighbor[] = eligibleEntries.map(([nid, ne]) => ({
    id: nid,
    x: ne.rig.root.position.x,
    z: ne.rig.root.position.z,
  }));
  const slotById = new Map<string, number>();
  eligibleEntries.forEach(([eid], idx) => slotById.set(eid, idx));
  const emergencyCandidates: EmergencyCandidate[] = eligibleEntries.map(([eid, ee]) => ({
    id: eid,
    position: ee.rig.root.position,
    damage: deps.damageMap.get(eid) ?? 0,
    stage: deps.fireStateMap.get(eid)?.stage ?? 'intact',
  }));

  deps.rigMap.forEach((entry, id) => {
    if (id === spellingRunnerId || deps.spellingHiddenIds.has(id)) return;
    if (!shouldAutoTrafficMoveActor(entry.meta, { ...autoTrafficCtx, isMainVehicle: entry.meta.isMainVehicle })) return;
    if (deps.fireStateMap.get(id)?.stage === 'exploded') return;

    const role = getVehicleRole(entry.meta);
    let agent = deps.trafficAgentMap.get(id);
    if (!agent || clockElapsed >= agent.retargetAt) {
      const occupied: TrafficNeighbor[] = [];
      for (const n of trafficNeighbors) {
        if (n.id === id) continue;
        occupied.push(n);
        const claimed = deps.trafficAgentMap.get(n.id);
        if (claimed) occupied.push({ id: `${n.id}_tgt`, x: claimed.targetX, z: claimed.targetZ });
      }
      agent = pickTrafficTarget(
        id, entry.rig.root.position, arenaLimit * 0.88, clockElapsed, role,
        occupied, agent?.angleSeed, slotById.get(id) ?? 0, totalEligible,
      );
      if (
        spellingActiveNow && spellingLayout && entry.meta.interaction !== 'aircraft' &&
        isPointInSpellingCorridor(agent.targetX, agent.targetZ, spellingLayout, 14.5)
      ) {
        const safeTgt = nudgeOutsideSpellingCorridor(
          agent.targetX, agent.targetZ, spellingLayout, 15.5, arenaLimit,
          Math.round(deps.hashPhaseSeed(id) * 100),
        );
        agent.targetX = safeTgt.x;
        agent.targetZ = safeTgt.z;
      }
      deps.trafficAgentMap.set(id, agent);
    }

    const prevDyn = deps.dynMap.get(id) ?? {
      position: { x: entry.rig.root.position.x, y: entry.rig.root.position.y, z: entry.rig.root.position.z },
      rotationY: entry.rig.root.rotation.y,
      speed: agent.cruiseSpeed * 0.6,
      steerAngle: 0, wheelSpin: 0, pitch: 0, roll: 0, verticalVel: 0,
    };

    const isAir = entry.meta.interaction === 'aircraft';
    const emergencyRole = getEmergencyRole(entry.meta.assetId);
    let aimX = agent.targetX;
    let aimZ = agent.targetZ;
    let speedTarget = isAir ? Math.max(15, agent.cruiseSpeed * 1.25) : agent.cruiseSpeed;

    if (emergencyRole === 'fire_truck') {
      const fireTarget = findNearestBurningTarget(entry.rig.root.position, emergencyCandidates, id);
      if (fireTarget) {
        const distFire = Math.hypot(fireTarget.position.x - entry.rig.root.position.x, fireTarget.position.z - entry.rig.root.position.z);
        aimX = fireTarget.position.x; aimZ = fireTarget.position.z;
        speedTarget = distFire < 12 ? 0 : 16.5;
      }
    } else if (emergencyRole === 'ambulance') {
      const injured = findNearestDamagedTarget(entry.rig.root.position, emergencyCandidates, id);
      if (injured) {
        const distInj = Math.hypot(injured.position.x - entry.rig.root.position.x, injured.position.z - entry.rig.root.position.z);
        aimX = injured.position.x; aimZ = injured.position.z;
        speedTarget = distInj < 9.5 ? 0 : 17;
      }
    } else if (emergencyRole === 'police_car' && lastCrashSpot && clockElapsed - lastCrashSpot.at < 12) {
      const distCrash = Math.hypot(lastCrashSpot.x - entry.rig.root.position.x, lastCrashSpot.z - entry.rig.root.position.z);
      aimX = lastCrashSpot.x; aimZ = lastCrashSpot.z;
      speedTarget = distCrash < 11 ? 0 : 20;
    }

    const sep = computeTrafficSeparation(id, entry.rig.root.position, trafficNeighbors, isAir ? 16 : 13.5);
    const step = stepAutonomousTrafficPose(
      entry.rig.root.position, entry.rig.root.rotation.y, prevDyn.speed,
      aimX, aimZ, speedTarget, dt, arenaLimit, isAir ? 1.5 : 2.35, sep,
    );
    if (step.arrived && !emergencyRole) agent.retargetAt = 0;

    if (spellingActiveNow && spellingLayout && !isAir && isPointInSpellingCorridor(step.x, step.z, spellingLayout, 14.5)) {
      const outside = nudgeOutsideSpellingCorridor(
        step.x, step.z, spellingLayout, 15.5, arenaLimit,
        Math.round(deps.hashPhaseSeed(id) * 100),
      );
      step.x = outside.x; step.z = outside.z;
      deps.trafficAgentMap.delete(id);
    }

    const groundY = deps.sampleWorldGround(cur.terrain, objs, step.x, step.z);
    const isBoatOnWater = entry.meta.assetId === 'kapal_laut' && deps.waterMesh.visible && groundY < activeBiomeWaterBaseY;
    const ny = isAir
      ? Math.max(groundY + 11, entry.meta.position.y + Math.sin(clockElapsed * 0.7 + id.length) * 1.6)
      : isBoatOnWater
        ? activeBiomeWaterBaseY - 0.12 + Math.sin(clockElapsed * 2.3 + id.length) * 0.14
        : groundY;

    entry.rig.root.position.set(step.x, ny, step.z);
    entry.rig.root.rotation.y = step.rotationY;
    entry.shadowDisc.position.set(step.x, groundY + 0.04, step.z);

    if (isHeroCharacter(entry.meta)) {
      deps.animateRobloxWalkPose(entry.rig, id, step.speed, false, isNinjaAsset(entry.meta));
    } else if (isMonsterAsset(entry.meta)) {
      const mp = computeMonsterStompPose(clockElapsed, step.speed, deps.hashPhaseSeed(id), null);
      if (entry.rig.limbs.length >= 4) {
        entry.rig.limbs[0].rotation.x = mp.legLX;
        entry.rig.limbs[1].rotation.x = mp.legRX;
        entry.rig.limbs[2].rotation.x = mp.armLX;
        entry.rig.limbs[3].rotation.x = mp.armRX;
      }
      entry.rig.bodyGroup.position.y = mp.bodyY;
      entry.rig.bodyGroup.rotation.set(mp.bodyPitch, 0, mp.bodyRoll);
    } else if (!isAir && !isBoatOnWater && entry.meta.interaction === 'vehicle') {
      const ch = stepVehicleChassis(deps.getChassisState(id), {
        assetId: entry.meta.assetId, speed: step.speed, yaw: step.rotationY,
        groundY, normal: sampleTerrainNormal(cur.terrain, step.x, step.z),
        targetSteer: 0, clockSec: clockElapsed, dt, phaseSeed: deps.hashPhaseSeed(id),
      });
      entry.rig.bodyGroup.rotation.set(ch.pitch, 0, ch.roll);
      entry.rig.bodyGroup.position.y = ch.bodyOffsetY;
      entry.rig.wheels.forEach((w) => { w.rotation.x -= ch.wheelDelta; });
    } else if (entry.meta.assetId === 'kapal_laut') {
      const bm = computeBoatMotion({ speed: step.speed, basePitch: 0, baseRoll: 0, clockSec: clockElapsed, phaseSeed: deps.hashPhaseSeed(id) });
      entry.rig.bodyGroup.rotation.set(bm.pitch, 0, bm.roll);
      entry.rig.bodyGroup.position.y = bm.heaveY;
    } else {
      const wr = resolveVehicleProfile(entry.meta.assetId).wheelRadius;
      entry.rig.wheels.forEach((w) => { w.rotation.x -= (step.speed * dt) / wr; });
    }
    prevDyn.position = { x: step.x, y: ny, z: step.z };
    prevDyn.rotationY = step.rotationY;
    prevDyn.speed = step.speed;
    deps.dynMap.set(id, prevDyn);
    deps.onTrafficEntryMoved?.(entry, id, prevDyn, step.speed);
  });
}
