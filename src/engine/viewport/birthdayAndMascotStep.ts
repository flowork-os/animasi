import * as THREE from 'three';
import type { SpellingLayout } from '../../sim/spelling.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import type { WorldPropSmashState } from '../../sim/worldColliders.ts';
import { updateRigColor, type ModelRig } from '../models.ts';
import type { SimulatorViewportProps } from './types.ts';

export interface BirthdayAndMascotState {
  lastCakeTextKey: string;
  lastCakeColor: string;
  riderCelebrateTimer: number;
}

export interface BirthdayAndMascotDeps {
  birthdayGroup: THREE.Group;
  cakeRig: ModelRig;
  topperGroup: THREE.Group;
  redrawBirthdayCakeText: (name: string, msg: string, colorHex: string) => void;
  partyBalloons: { mesh: THREE.Object3D; phase: number }[];
  studioPropSmash: Map<'counting_tower' | 'birthday_cake', WorldPropSmashState>;
  camera: THREE.PerspectiveCamera;
  riderGroup: THREE.Group;
  riderHead: THREE.Object3D;
  partyHatGroup: THREE.Object3D;
  leftArmPivot: THREE.Object3D;
  rightArmPivot: THREE.Object3D;
  fireworks: { mesh: THREE.Mesh; vel: THREE.Vector3; life: number; maxLife: number; active: boolean }[];
  queuedFireworks: { delay: number; origin: THREE.Vector3; color: string }[];
  launchFireworkBurst: (origin: THREE.Vector3, colorHex: string) => void;
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export function stepBirthdayMascotAndFireworks(
  deps: BirthdayAndMascotDeps,
  state: BirthdayAndMascotState,
  cur: SimulatorViewportProps,
  objs: SceneObject[],
  spellingLayout: SpellingLayout | null,
  riderHost: { rig: ModelRig; meta: SceneObject } | null | undefined,
  dt: number,
  clockElapsed: number,
): void {
  const showBday = Boolean(cur.birthdaySettings?.active);
  deps.birthdayGroup.visible = showBday && !deps.studioPropSmash.get('birthday_cake')?.hidden;
  if (showBday && cur.birthdaySettings && !deps.studioPropSmash.has('birthday_cake')) {
    const bName = cur.birthdaySettings.childName || 'ARKA';
    const bMsg = cur.birthdaySettings.cakeMessage || 'HAPPY BIRTHDAY';
    const bCol = cur.birthdaySettings.vehicleColor || '#f472b6';
    const textKey = `${bName}|${bMsg}|${bCol}`;
    if (textKey !== state.lastCakeTextKey) {
      state.lastCakeTextKey = textKey;
      deps.redrawBirthdayCakeText(bName, bMsg, bCol);
    }
    if (bCol !== state.lastCakeColor) {
      state.lastCakeColor = bCol;
      updateRigColor(deps.cakeRig, bCol);
      deps.cakeRig.bodyGroup.children.forEach((child) => {
        if (child instanceof THREE.Mesh && child.position.y > 0.9 && child.position.y < 1.2) {
          const m = child.material;
          if (m instanceof THREE.MeshStandardMaterial) m.color.set(bCol);
        }
      });
    }
    let bx = -10;
    let bz = 6;
    const isShortCake = cur.recordAspect === '9:16';
    if (cur.spelling?.active && spellingLayout && spellingLayout.letters.length > 0) {
      const firstL = spellingLayout.letters[0];
      const nextL = spellingLayout.letters[1] ?? firstL;
      const dx = nextL.x - firstL.x;
      const dz = nextL.z - firstL.z;
      const len = Math.hypot(dx, dz) || 1;
      const lateral = isShortCake ? 5.6 : 9.8;
      bx = firstL.x + (-dz / len) * lateral;
      bz = firstL.z + (dx / len) * lateral;
    }
    const bGy = deps.sampleWorldGround(cur.terrain, objs, bx, bz);
    deps.birthdayGroup.position.set(bx, bGy, bz);
    deps.birthdayGroup.rotation.set(0, 0, 0);
    deps.cakeRig.root.rotation.y += 0.25 * dt;
    const toCamX = deps.camera.position.x - deps.birthdayGroup.position.x;
    const toCamZ = deps.camera.position.z - deps.birthdayGroup.position.z;
    deps.topperGroup.rotation.y = Math.atan2(toCamX, toCamZ) - deps.cakeRig.root.rotation.y;
    for (const bal of deps.partyBalloons) {
      bal.mesh.position.y = 5.6 + Math.sin(clockElapsed * 1.9 + bal.phase) * 0.65;
    }
  }

  const showRider = Boolean(cur.birthdaySettings?.active || cur.spelling?.active);
  const riderHostIsChar = riderHost?.meta.interaction === 'character';
  deps.riderGroup.visible = showRider && Boolean(riderHost) && !riderHostIsChar;
  if (deps.riderGroup.visible && riderHost) {
    state.riderCelebrateTimer = Math.max(0, state.riderCelebrateTimer - dt);
    const excited = state.riderCelebrateTimer > 0;
    const hostPos = riderHost.rig.root.position;
    const hostRotY = riderHost.rig.root.rotation.y;
    const bounceY = Math.abs(Math.sin(clockElapsed * (excited ? 10 : 4.2))) * (excited ? 0.45 : 0.14);
    const backOff = -riderHost.meta.halfExtents.z * 0.22 * riderHost.meta.scale;
    const baseSeatY = hostPos.y + Math.max(1.35, riderHost.meta.halfExtents.y * 0.92) * riderHost.meta.scale;
    deps.riderGroup.position.set(hostPos.x + Math.sin(hostRotY) * backOff, baseSeatY + bounceY, hostPos.z + Math.cos(hostRotY) * backOff);
    deps.riderGroup.rotation.y = hostRotY;
    deps.partyHatGroup.visible = Boolean(cur.birthdaySettings?.active);
    const waveSpeed = excited ? 13.5 : 5.5;
    deps.leftArmPivot.rotation.z = 0.55 + Math.sin(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
    deps.rightArmPivot.rotation.z = -0.55 - Math.cos(clockElapsed * waveSpeed) * (excited ? 0.72 : 0.42);
    deps.riderHead.rotation.z = Math.sin(clockElapsed * (excited ? 8 : 3)) * 0.12;
  }

  for (let i = deps.queuedFireworks.length - 1; i >= 0; i--) {
    deps.queuedFireworks[i].delay -= dt;
    if (deps.queuedFireworks[i].delay <= 0) {
      const q = deps.queuedFireworks.splice(i, 1)[0];
      deps.launchFireworkBurst(q.origin, q.color);
    }
  }
  for (const p of deps.fireworks) {
    if (!p.active) continue;
    p.life += dt;
    if (p.life >= p.maxLife) {
      p.active = false;
      p.mesh.visible = false;
      continue;
    }
    p.vel.y -= 9.8 * dt;
    p.mesh.position.addScaledVector(p.vel, dt);
    p.mesh.scale.setScalar(Math.max(0.08, (1 - p.life / p.maxLife) * 1.35));
  }
}
