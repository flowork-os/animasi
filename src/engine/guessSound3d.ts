import * as THREE from 'three';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import type { SceneObject } from '../sim/types.ts';
import type { GuessSoundEpisodePlan, GuessSoundRound } from '../sim/eduModes/guessSound.ts';
import type { EpisodeLang } from '../sim/eduAutoDirector.ts';
import { createMarqueeTexture, createStopPadTexture } from './guessSound/textures.ts';
import { buildGarageBay, disposeGroupMeshes, type MysteryGarageBay } from './guessSound/garageBay.ts';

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
  disposeActors: () => void;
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
  const actorContainer = new THREE.Group();
  actorContainer.name = 'gs_active_actor';
  root.add(garagesGroup, actorContainer);

  const sharedStopTex = createStopPadTexture();
  let bays: MysteryGarageBay[] = [];
  let activeActorRig: ModelRig | null = null;
  let activeActorAssetId: string | null = null;
  let activeActorBaseYOffset = 0;
  let activeLang: EpisodeLang = 'id';
  const actorWorldPos = new THREE.Vector3();

  const clearActor = () => {
    if (activeActorRig) {
      actorContainer.remove(activeActorRig.root);
      activeActorRig = null;
      activeActorAssetId = null;
      activeActorBaseYOffset = 0;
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
    clearActor();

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
      ? 3.1
      : round.winner.family === 'character'
        ? 3.4
        : round.winner.family === 'air_sea'
          ? 5.6
          : 5.2;
    rig.root.scale.setScalar(Math.min(2.1, Math.max(0.42, targetDim / maxDim)));
    const fittedBox = new THREE.Box3().setFromObject(rig.root);
    activeActorBaseYOffset = -fittedBox.min.y + 0.14;

    actorContainer.add(rig.root);
    activeActorRig = rig;
    activeActorAssetId = round.winner.assetId;

    const gy = groundSampler(round.approachPos.x, round.approachPos.z);
    actorContainer.position.set(round.approachPos.x, gy + activeActorBaseYOffset, round.approachPos.z);
    actorContainer.rotation.set(0, round.headingRotY, 0);
    actorWorldPos.copy(actorContainer.position);

    const bay = bays.find((b) => b.roundIndex === round.roundIndex);
    if (bay) setBayMarquee(bay, false, lang);
  };

  const populateEpisode = (
    plan: GuessSoundEpisodePlan,
    groundSampler: (x: number, z: number) => number,
  ) => {
    clearGarages();
    activeLang = plan.lang;
    root.position.set(0, 0, 0);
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
    if (activeActorAssetId !== round.winner.assetId) setActiveRound(round, groundSampler, lang);

    const px =
      pose.trackT <= 1
        ? round.approachPos.x + (round.stopPos.x - round.approachPos.x) * Math.max(0, pose.trackT)
        : round.stopPos.x + (round.exitPos.x - round.stopPos.x) * Math.min(1, pose.trackT - 1);
    const pz =
      pose.trackT <= 1
        ? round.approachPos.z + (round.stopPos.z - round.approachPos.z) * Math.max(0, pose.trackT)
        : round.stopPos.z + (round.exitPos.z - round.stopPos.z) * Math.min(1, pose.trackT - 1);
    const gy = groundSampler(px, pz);

    let hopY = 0;
    let yawWiggle = 0;
    const isCreature =
      round.winner.family === 'bird' ||
      round.winner.family === 'animal' ||
      round.winner.family === 'wild_animal';
    if (pose.revealed && pose.stoppedAtGarage) {
      hopY = Math.abs(Math.sin(clockSec * 5.2)) * 0.32;
      yawWiggle = Math.sin(clockSec * 3.0) * 0.14;
    } else if (!pose.stoppedAtGarage && pose.speedNorm > 0.05) {
      hopY =
        round.winner.family === 'bird'
          ? 0.55 + Math.sin(clockSec * 5.5) * 0.18
          : round.winner.family === 'air_sea' && round.winner.assetId !== 'kapal_laut'
            ? 0.7 + Math.sin(clockSec * 3.5) * 0.15
            : Math.abs(Math.sin(clockSec * 7.5)) * 0.06 * pose.speedNorm;
    } else if (pose.stoppedAtGarage && isCreature) {
      hopY = Math.abs(Math.sin(clockSec * 2.8)) * 0.08;
    }

    actorContainer.position.set(px, gy + activeActorBaseYOffset + hopY, pz);
    actorContainer.rotation.set(0, round.headingRotY + yawWiggle, 0);
    actorWorldPos.copy(actorContainer.position);

    if (activeActorRig) {
      const spinRate = pose.speedNorm * 8.5 * dt;
      if (spinRate > 0.0001) activeActorRig.wheels.forEach((w) => { w.rotation.x += spinRate; });
      activeActorRig.propellers.forEach((prop) => {
        prop.rotation.y += (pose.speedNorm > 0.05 ? 16 : 4.5) * dt;
      });
      if (activeActorRig.limbs.length > 0) {
        const swingAmp = pose.speedNorm > 0.05 ? 0.55 * pose.speedNorm : pose.revealed ? 0.38 : 0.08;
        const swingFreq = pose.speedNorm > 0.05 ? 8.0 : pose.revealed ? 6.0 : 2.2;
        activeActorRig.limbs.forEach((limb, idx) => {
          limb.rotation.x = Math.sin(clockSec * swingFreq + idx * Math.PI) * swingAmp;
        });
      }
      const redMeshes = activeActorRig.sirenRedMeshes ?? [];
      const blueMeshes = activeActorRig.sirenBlueMeshes ?? [];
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
        continue;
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
    getActorWorldPos: () => actorWorldPos.clone(),
    disposeActors,
  };
}
