import * as THREE from 'three';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import type { SceneObject } from '../sim/types.ts';
import type { GuessSoundEpisodePlan, GuessSoundRound } from '../sim/eduModes/guessSound.ts';
import type { EpisodeLang } from '../sim/eduAutoDirector.ts';
import { createMarqueeTexture, createStopPadTexture } from './guessSound/textures.ts';
import { buildGarageBay, disposeGroupMeshes, type MysteryGarageBay } from './guessSound/garageBay.ts';
import { getCustomQuizImageUrl } from './customQuizStore.ts';
import { createCustomImageStand, type CustomImageStandHandle } from './shadowQuizCustomPlane.ts';

export interface GuessSoundDrivePose {
  trackT: number;
  speedNorm: number;
  stoppedAtGarage: boolean;
  revealed: boolean;
  glowPulse: number;
}

export interface GuessSoundStageHandle {
  root: THREE.Group;
  populateEpisode: (
    plan: GuessSoundEpisodePlan,
    groundSampler: (x: number, z: number) => number,
  ) => void;
  setActiveRound: (
    round: GuessSoundRound,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => void;
  updatePose: (
    round: GuessSoundRound,
    pose: GuessSoundDrivePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => void;
  getActorWorldPos: () => THREE.Vector3;
  getHostMeta: () => { assetId: string; isCharacter: boolean };
  disposeActors: () => void;
}

const CHARACTER_HOST_IDS = new Set([
  'citizen', 'robot_unit', 'roblox_avatar', 'ninja_unit', 'monster_titan',
  'satria_bintang', 'penjaga_lampion', 'penjelajah_aurora', 'siluman_rubah',
]);

function lerpAngleRad(from: number, to: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * Math.max(0, Math.min(1, alpha));
}

function makeTempSceneObject(assetId: string, color: string, idx: number): SceneObject {
  return {
    id: `gs_actor_${idx}_${assetId}`,
    name: assetId,
    assetId,
    category: 'kendaraan',
    interaction: 'vehicle',
    position: { x: 0, y: 0, z: 0 },
    rotationY: 0,
    scale: 1,
    color,
    visible: true,
    waypoints: [],
    halfExtents: { x: 1.5, y: 1.5, z: 2.5 },
    mass: 1000,
    maxSpeed: 18,
  };
}

/**
 * Creates the Drive-to-Garage Track 3D stage for the Tebak Suara! auto education mode.
 */
export function createGuessSoundStage(): GuessSoundStageHandle {
  const root = new THREE.Group();
  root.name = 'guess_sound_stage';
  root.visible = false;

  const garagesGroup = new THREE.Group();
  garagesGroup.name = 'gs_garages';
  const hiddenActorContainer = new THREE.Group();
  hiddenActorContainer.name = 'gs_hidden_actor';
  const hostVehicleContainer = new THREE.Group();
  hostVehicleContainer.name = 'gs_host_vehicle';
  root.add(garagesGroup, hiddenActorContainer, hostVehicleContainer);

  const sharedStopTex = createStopPadTexture();
  let bays: MysteryGarageBay[] = [];
  let hiddenActorRig: ModelRig | null = null;
  let hiddenCustomStand: CustomImageStandHandle | null = null;
  let hiddenActorAssetId: string | null = null;
  let hiddenActorBaseYOffset = 0;
  let revealProgress = 0;
  let hostVehicleRig: ModelRig | null = null;
  let hostVehicleAssetId: string | null = null;
  let hostVehicleColor: string | null = null;
  let hostVehicleBaseYOffset = 0;
  let activeLang: EpisodeLang = 'id';
  let smoothHostYaw = 0;
  let hostYawInit = false;
  let lastSpeedNorm = 0;
  let smoothPitch = 0;
  let smoothRoll = 0;
  const hostWorldPos = new THREE.Vector3();

  const ensureHostVehicle = (assetId = 'suv_offroad', color = '#f59e0b') => {
    if (hostVehicleRig && hostVehicleAssetId === assetId && hostVehicleColor === color) return;
    if (hostVehicleRig) {
      hostVehicleContainer.remove(hostVehicleRig.root);
      hostVehicleRig = null;
    }
    let rig: ModelRig;
    try {
      rig = buildSceneObjectRig(makeTempSceneObject(assetId, color, 999));
    } catch {
      rig = buildSceneObjectRig(makeTempSceneObject('suv_offroad', color, 999));
    }
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    rig.root.scale.setScalar(Math.min(1.5, Math.max(0.55, 4.8 / maxDim)));
    const fittedBox = new THREE.Box3().setFromObject(rig.root);
    hostVehicleBaseYOffset = -fittedBox.min.y + 0.08;
    hostVehicleContainer.add(rig.root);
    hostVehicleRig = rig;
    hostVehicleAssetId = assetId;
    hostVehicleColor = color;
  };

  const clearActor = () => {
    if (hiddenActorRig) {
      hiddenActorContainer.remove(hiddenActorRig.root);
      hiddenActorRig = null;
    }
    if (hiddenCustomStand) {
      hiddenActorContainer.remove(hiddenCustomStand.group);
      hiddenCustomStand.dispose();
      hiddenCustomStand = null;
    }
    hiddenActorAssetId = null;
    hiddenActorBaseYOffset = 0;
    if (hostVehicleRig) {
      hostVehicleContainer.remove(hostVehicleRig.root);
      hostVehicleRig = null;
      hostVehicleAssetId = null;
      hostVehicleColor = null;
      hostVehicleBaseYOffset = 0;
    }
  };

  const clearGarages = () => {
    for (const bay of bays) {
      garagesGroup.remove(bay.group);
      disposeGroupMeshes(bay.group, sharedStopTex);
    }
    bays = [];
  };

  const disposeActors = () => { clearActor(); clearGarages(); };

  const setBayMarquee = (bay: MysteryGarageBay, revealed: boolean, lang: EpisodeLang) => {
    if (bay.revealed === revealed) return;
    bay.revealed = revealed;
    bay.marqueeMat.map?.dispose();
    const tex = createMarqueeTexture(
      revealed ? 'reveal' : 'mystery',
      bay.accentHex,
      bay.roundIndex + 1,
      revealed ? bay.round.winner : undefined,
      lang,
    );
    bay.marqueeMat.map = tex;
    bay.marqueeMat.emissiveMap = tex;
    bay.marqueeMat.emissiveIntensity = revealed ? 0.35 : 0.25;
    bay.marqueeMat.needsUpdate = true;
  };

  const setActiveRound = (
    round: GuessSoundRound,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => {
    activeLang = lang;
    ensureHostVehicle(hostVehicleAssetId ?? 'suv_offroad', hostVehicleColor ?? '#f59e0b');
    if (hiddenActorRig) {
      hiddenActorContainer.remove(hiddenActorRig.root);
      hiddenActorRig = null;
    }
    if (hiddenCustomStand) {
      hiddenActorContainer.remove(hiddenCustomStand.group);
      hiddenCustomStand.dispose();
      hiddenCustomStand = null;
    }
    hiddenActorAssetId = null;
    hiddenActorBaseYOffset = 0;

    if (round.winner.customItemId) {
      const stand = createCustomImageStand(getCustomQuizImageUrl(round.winner.customItemId), round.garageColor.hex);
      stand.setSilhouetteMode(false);
      hiddenCustomStand = stand;
      hiddenActorContainer.add(stand.group);
      hiddenActorAssetId = round.winner.assetId;
      hiddenActorBaseYOffset = 0.2;
      revealProgress = 0;
    } else {
      const rig = buildSceneObjectRig(
        makeTempSceneObject(round.winner.assetId, round.garageColor.hex, round.roundIndex),
      );
      const box = new THREE.Box3().setFromObject(rig.root);
      const size = new THREE.Vector3();
      box.getSize(size);
      const maxDim = Math.max(size.x, size.y, size.z, 0.5);
      const isCreature =
        round.winner.family === 'bird' ||
        round.winner.family === 'animal' ||
        round.winner.family === 'wild_animal';
      const targetDim = isCreature
        ? 3.8
        : round.winner.family === 'character'
          ? 3.8
          : round.winner.family === 'air_sea'
            ? 5.2
            : 5.0;
      rig.root.scale.setScalar(Math.min(2.4, Math.max(0.42, targetDim / maxDim)));
      const fittedBox = new THREE.Box3().setFromObject(rig.root);
      hiddenActorBaseYOffset = -fittedBox.min.y + 0.14;

      hiddenActorContainer.add(rig.root);
      hiddenActorRig = rig;
      hiddenActorAssetId = round.winner.assetId;
      revealProgress = 0;
    }

    // Park hidden mystery actor INSIDE the closed garage facing the front door (+local Z)
    const stopGy = groundSampler(round.stopPos.x, round.stopPos.z);
    hiddenActorContainer.position.set(round.stopPos.x, stopGy + hiddenActorBaseYOffset, round.stopPos.z);
    hiddenActorContainer.rotation.set(0, round.headingRotY + Math.PI, 0);
    hiddenActorContainer.scale.setScalar(1);
    hiddenActorContainer.visible = false;

    const appGy = groundSampler(round.driveFromPos.x, round.driveFromPos.z);
    const startDx = round.curveCtrlPos.x - round.driveFromPos.x;
    const startDz = round.curveCtrlPos.z - round.driveFromPos.z;
    const startYaw = Math.hypot(startDx, startDz) > 0.2 ? Math.atan2(-startDx, -startDz) : round.headingRotY;
    smoothHostYaw = startYaw;
    hostYawInit = true;
    lastSpeedNorm = 0;
    smoothPitch = 0;
    smoothRoll = 0;
    hostVehicleContainer.position.set(round.driveFromPos.x, appGy + hostVehicleBaseYOffset, round.driveFromPos.z);
    hostVehicleContainer.rotation.set(0, startYaw, 0);
    hostWorldPos.copy(hostVehicleContainer.position);

    const bay = bays.find((b) => b.roundIndex === round.roundIndex);
    if (bay) {
      bay.doorOpenAmount = 0;
      bay.shutterDoor.position.y = 2.86;
      bay.shutterDoor.scale.y = 1;
      bay.shutterDoor.visible = true;
      setBayMarquee(bay, false, lang);
    }
  };

  const populateEpisode = (
    plan: GuessSoundEpisodePlan,
    groundSampler: (x: number, z: number) => number,
  ) => {
    clearGarages();
    activeLang = plan.lang;
    root.position.set(0, 0, 0);
    ensureHostVehicle(plan.hostActorId, plan.hostColor);
    for (const round of plan.rounds) {
      const gy = groundSampler(round.stopPos.x, round.stopPos.z);
      const bay = buildGarageBay(round, plan.lang, gy, sharedStopTex);
      garagesGroup.add(bay.group);
      bays.push(bay);
    }
    if (plan.rounds[0]) setActiveRound(plan.rounds[0], groundSampler, plan.lang);
  };

  const updatePose = (
    round: GuessSoundRound,
    pose: GuessSoundDrivePose,
    clockSec: number,
    dt: number,
    groundSampler: (x: number, z: number) => number,
    lang: EpisodeLang,
  ) => {
    if (hiddenActorAssetId !== round.winner.assetId) setActiveRound(round, groundSampler, lang);

    const fx = -Math.sin(round.headingRotY);
    const fz = -Math.cos(round.headingRotY);
    const rx = -fz;
    const rz = fx;
    const hostStopX = round.stopPos.x - fx * 21.0;
    const hostStopZ = round.stopPos.z - fz * 21.0;

    let hx = hostStopX;
    let hz = hostStopZ;
    let targetYaw = round.headingRotY;
    if (pose.trackT <= 1) {
      const t = Math.max(0, Math.min(1, pose.trackT));
      const u = 1 - t;
      const p0 = round.driveFromPos;
      const p1 = round.curveCtrlPos;
      hx = u * u * p0.x + 2 * u * t * p1.x + t * t * hostStopX;
      hz = u * u * p0.z + 2 * u * t * p1.z + t * t * hostStopZ;
      const tx = 2 * u * (p1.x - p0.x) + 2 * t * (hostStopX - p1.x);
      const tz = 2 * u * (p1.z - p0.z) + 2 * t * (hostStopZ - p1.z);
      const tanYaw = Math.hypot(tx, tz) > 0.05 ? Math.atan2(-tx, -tz) : round.headingRotY;
      // Smoothly align yaw to face the closed garage door as the host gently brakes
      const alignBlend = t > 0.65 ? (t - 0.65) / 0.35 : 0;
      targetYaw = lerpAngleRad(tanYaw, round.headingRotY, alignBlend * alignBlend);
    } else {
      // Smooth single quadratic Bezier arc around the side of the garage toward exitPos
      const t = Math.max(0, Math.min(1, pose.trackT - 1));
      const u = 1 - t;
      const p0x = hostStopX;
      const p0z = hostStopZ;
      const p1x = round.stopPos.x + rx * 14.5 * round.cameraSide - fx * 3.0;
      const p1z = round.stopPos.z + rz * 14.5 * round.cameraSide - fz * 3.0;
      const p2x = round.exitPos.x;
      const p2z = round.exitPos.z;
      hx = u * u * p0x + 2 * u * t * p1x + t * t * p2x;
      hz = u * u * p0z + 2 * u * t * p1z + t * t * p2z;
      const tx = 2 * u * (p1x - p0x) + 2 * t * (p2x - p1x);
      const tz = 2 * u * (p1z - p0z) + 2 * t * (p2z - p1z);
      targetYaw = Math.hypot(tx, tz) > 0.05 ? Math.atan2(-tx, -tz) : round.headingRotY;
    }

    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    if (!hostYawInit) {
      smoothHostYaw = targetYaw;
      hostYawInit = true;
    }
    const prevYaw = smoothHostYaw;
    smoothHostYaw = lerpAngleRad(smoothHostYaw, targetYaw, 1 - Math.exp(-5.2 * safeDt));
    const yawRate = Math.atan2(Math.sin(smoothHostYaw - prevYaw), Math.cos(smoothHostYaw - prevYaw)) / safeDt;
    const accel = (pose.speedNorm - lastSpeedNorm) / safeDt;
    lastSpeedNorm = pose.speedNorm;
    const targetPitch = Math.max(-0.07, Math.min(0.07, -accel * 0.045));
    const targetRoll = Math.max(-0.09, Math.min(0.09, yawRate * pose.speedNorm * 0.055));
    smoothPitch += (targetPitch - smoothPitch) * (1 - Math.exp(-6.0 * safeDt));
    smoothRoll += (targetRoll - smoothRoll) * (1 - Math.exp(-6.0 * safeDt));

    const hGy = groundSampler(hx, hz);
    const driveBounce = !pose.stoppedAtGarage && pose.speedNorm > 0.05 ? Math.abs(Math.sin(clockSec * 7.5)) * 0.04 * pose.speedNorm : 0;
    hostVehicleContainer.position.set(hx, hGy + hostVehicleBaseYOffset + driveBounce, hz);
    hostVehicleContainer.rotation.set(smoothPitch, smoothHostYaw, smoothRoll);
    hostWorldPos.copy(hostVehicleContainer.position);

    if (hostVehicleRig) {
      const spinRate = pose.speedNorm * 7.2 * safeDt;
      if (spinRate > 0.0001) hostVehicleRig.wheels.forEach((w) => { w.rotation.x += spinRate; });
      if (hostVehicleRig.limbs.length > 0 && !pose.stoppedAtGarage && pose.speedNorm > 0.05) {
        hostVehicleRig.limbs.forEach((limb, idx) => {
          limb.rotation.x = Math.sin(clockSec * 8.0 + idx * Math.PI) * 0.45 * pose.speedNorm;
        });
      }
    }

    // Animate revealed mystery actor emerging OUT of the open garage onto the front pad
    if (pose.revealed) {
      revealProgress = Math.min(1, revealProgress + dt * 1.65);
    } else {
      revealProgress = Math.max(0, revealProgress - dt * 4.5);
    }
    const easeOut = 1 - Math.pow(1 - revealProgress, 3);
    const revealOutDist = 7.8 * easeOut;
    const emergedX = round.stopPos.x - fx * revealOutDist;
    const emergedZ = round.stopPos.z - fz * revealOutDist;
    const emergedGy = groundSampler(emergedX, emergedZ);
    let hopY = 0;
    let yawWiggle = 0;
    if (pose.revealed) {
      hopY = Math.abs(Math.sin(clockSec * 5.6)) * 0.36;
      yawWiggle = Math.sin(clockSec * 3.0) * 0.22;
    }
    hiddenActorContainer.visible = pose.revealed;
    hiddenActorContainer.scale.setScalar(0.85 + 0.15 * easeOut);
    hiddenActorContainer.position.set(emergedX, emergedGy + hiddenActorBaseYOffset + hopY, emergedZ);
    hiddenActorContainer.rotation.set(0, round.headingRotY + Math.PI + yawWiggle, 0);

    if (hiddenActorRig && pose.revealed) {
      hiddenActorRig.propellers.forEach((prop) => { prop.rotation.y += 14 * dt; });
      if (hiddenActorRig.limbs.length > 0) {
        hiddenActorRig.limbs.forEach((limb, idx) => {
          limb.rotation.x = Math.sin(clockSec * 6.5 + idx * Math.PI) * 0.42;
        });
      }
      const redMeshes = hiddenActorRig.sirenRedMeshes ?? [];
      const blueMeshes = hiddenActorRig.sirenBlueMeshes ?? [];
      if (redMeshes.length > 0 || blueMeshes.length > 0) {
        const redOn = Math.floor(clockSec * 7) % 2 === 0;
        redMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && 'emissiveIntensity' in mat) mat.emissiveIntensity = redOn ? 2.4 : 0.2;
        });
        blueMeshes.forEach((m) => {
          const mat = m.material as THREE.MeshStandardMaterial;
          if (mat && 'emissiveIntensity' in mat) mat.emissiveIntensity = redOn ? 0.2 : 2.4;
        });
      }
    }

    for (const bay of bays) {
      const isCurrent = bay.roundIndex === round.roundIndex;
      if (!isCurrent) {
        bay.glowMat.emissiveIntensity = 0.25;
        bay.beaconMat.emissiveIntensity = 0.2;
        bay.stopStripMat.emissiveIntensity = 0.15;
        bay.group.position.x = bay.baseX;
        bay.group.position.z = bay.baseZ;
        continue;
      }

      // Smoothly animate the closed garage rollup shutter door open on REVEAL
      const targetOpen = pose.revealed ? 1 : 0;
      bay.doorOpenAmount += (targetOpen - bay.doorOpenAmount) * Math.min(1, dt * 3.8);
      const openFrac = Math.max(0, Math.min(1, bay.doorOpenAmount));
      bay.shutterDoor.scale.y = Math.max(0.06, 1 - openFrac * 0.94);
      bay.shutterDoor.position.y = 2.86 + openFrac * 2.75;
      bay.shutterDoor.visible = openFrac < 0.96;

      // Subtle vibrating shake while closed garage plays mystery clue sound!
      if (pose.stoppedAtGarage && !pose.revealed) {
        bay.group.position.x = bay.baseX + Math.sin(clockSec * 28) * 0.08;
        bay.group.position.z = bay.baseZ + Math.cos(clockSec * 24) * 0.06;
        bay.shutterMat.emissiveIntensity = 0.38 + Math.abs(Math.sin(clockSec * 7.5)) * 0.48;
      } else {
        bay.group.position.x = bay.baseX;
        bay.group.position.z = bay.baseZ;
        bay.shutterMat.emissiveIntensity = 0.34;
      }

      bay.glowMat.emissiveIntensity = pose.glowPulse;
      bay.beaconMat.emissiveIntensity = pose.stoppedAtGarage
        ? 0.4 + Math.abs(Math.sin(clockSec * 6.0)) * 1.4
        : 0.45;
      bay.stopStripMat.color.set(pose.revealed ? '#10b981' : '#ef4444');
      bay.stopStripMat.emissive.set(pose.revealed ? '#10b981' : '#ef4444');
      bay.stopStripMat.emissiveIntensity = pose.stoppedAtGarage ? 1.15 : 0.4;
      setBayMarquee(bay, pose.revealed, activeLang);
    }
  };

  return {
    root,
    populateEpisode,
    setActiveRound,
    updatePose,
    getActorWorldPos: () => hostWorldPos.clone(),
    getHostMeta: () => {
      const assetId = hostVehicleAssetId ?? 'suv_offroad';
      return { assetId, isCharacter: CHARACTER_HOST_IDS.has(assetId) };
    },
    disposeActors,
  };
}
