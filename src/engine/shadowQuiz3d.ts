import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type {
  ShadowQuizDrivePose,
  ShadowQuizEpisodePlan,
  ShadowQuizRound,
  ShadowQuizTurntablePose,
} from '../sim/shadowQuiz/index.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import { getCustomQuizImageUrl } from './customQuizStore.ts';
import { createCustomImageStand, type CustomImageStandHandle } from './shadowQuizCustomPlane.ts';
import { createShadowQuizConeTexture } from './shadowQuizBackdrop.ts';

const CHARACTER_HOST_IDS = new Set([
  'citizen', 'robot_unit', 'roblox_avatar', 'ninja_unit', 'monster_titan',
  'satria_bintang', 'penjaga_lampion', 'penjelajah_aurora', 'siluman_rubah',
]);

function lerpAngleRad(from: number, to: number, alpha: number): number {
  const diff = Math.atan2(Math.sin(to - from), Math.cos(to - from));
  return from + diff * Math.max(0, Math.min(1, alpha));
}

export function createShadowQuizStage() {
  const root = new THREE.Group();
  root.name = 'shadow_quiz_stage';
  root.visible = false;

  const pedestalHeight = 0.72;
  const pedestalTopY = pedestalHeight;

  const stagePadsGroup = new THREE.Group();
  const stageCore = new THREE.Group();
  const hostContainer = new THREE.Group();
  root.add(stagePadsGroup, stageCore, hostContainer);

  // Active glowing spotlight stage positioned right on the real map terrain (no opaque wall blocking reklame!)
  const turntable = new THREE.Group();
  stageCore.add(turntable);

  const pedBaseGeo = new THREE.CylinderGeometry(3.85, 4.4, pedestalHeight, 36);
  const pedBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.35 });
  const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
  pedBase.position.y = pedestalHeight * 0.5;
  turntable.add(pedBase);

  const pedTopGeo = new THREE.CylinderGeometry(3.55, 3.65, 0.08, 36);
  const pedTopMat = new THREE.MeshStandardMaterial({
    color: '#fefce8', roughness: 0.25, metalness: 0.05, emissive: '#fef3c7', emissiveIntensity: 0.22,
  });
  const pedTop = new THREE.Mesh(pedTopGeo, pedTopMat);
  pedTop.position.y = pedestalTopY + 0.02;
  turntable.add(pedTop);

  const ringGeo = new THREE.TorusGeometry(3.85, 0.14, 10, 48);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', fog: false });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = pedestalTopY + 0.04;
  turntable.add(ringMesh);

  // Bright vertical backdrop halo card BEHIND the rotating silhouette so black silhouette pops clearly over any map
  const haloGeo = new THREE.CircleGeometry(4.75, 48);
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#fef9c3', transparent: true, opacity: 0.94, side: THREE.DoubleSide, fog: false,
  });
  const haloDisc = new THREE.Mesh(haloGeo, haloMat);
  haloDisc.position.set(0, pedestalTopY + 3.05, -4.65);
  stageCore.add(haloDisc);

  const haloRimGeo = new THREE.RingGeometry(4.72, 4.98, 48);
  const haloRimMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide, fog: false });
  const haloRim = new THREE.Mesh(haloRimGeo, haloRimMat);
  haloRim.position.copy(haloDisc.position);
  stageCore.add(haloRim);

  const coneTex = createShadowQuizConeTexture();
  const coneGeo = new THREE.CylinderGeometry(1.15, 4.6, 13.5, 28, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fef9c3', map: coneTex, transparent: true, opacity: 0.36, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const spotlightCone = new THREE.Mesh(coneGeo, coneMat);
  spotlightCone.position.y = pedestalTopY + 6.75;
  stageCore.add(spotlightCone);

  const stageKey = new THREE.PointLight('#ffffff', 28, 30, 1.4);
  stageKey.position.set(4.5, 7.5, 6.5);
  stageCore.add(stageKey);

  const silhouetteMat = new THREE.MeshBasicMaterial({ color: '#06090f', fog: false });
  const actorMount = new THREE.Group();
  actorMount.position.set(0, pedestalTopY + 0.06, 0);
  turntable.add(actorMount);

  let currentRig: ModelRig | null = null;
  let customStand: CustomImageStandHandle | null = null;
  let hostRig: ModelRig | null = null;
  let hostAssetId = 'suv_offroad';
  let currentAssetId: string | null = null;
  let currentIsSilhouette = true;
  let currentAccentColor = new THREE.Color('#38bdf8');
  let smoothHostYaw = 0;
  let hostYawInit = false;
  const savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const worldPos = new THREE.Vector3();
  const hostWorldPos = new THREE.Vector3();
  const amberCol = new THREE.Color('#f59e0b');
  const brightRevealCol = new THREE.Color('#fef9c3');

  function clearActor(): void {
    if (currentRig) {
      savedMaterials.forEach((origMat, mesh) => { mesh.material = origMat; });
      savedMaterials.clear();
      actorMount.remove(currentRig.root);
      currentRig = null;
    }
    if (customStand) {
      actorMount.remove(customStand.group);
      customStand.dispose();
      customStand = null;
    }
    currentAssetId = null;
  }

  function clearHost(): void {
    if (hostRig) {
      hostContainer.remove(hostRig.root);
      hostRig = null;
    }
    hostYawInit = false;
  }

  function ensureHostVehicle(assetId: string, color: string): void {
    if (hostRig && hostAssetId === assetId) return;
    clearHost();
    hostAssetId = assetId || 'suv_offroad';
    const obj = createSceneObjectFromCatalog(hostAssetId, { x: 0, y: 0, z: 0 })
      ?? createSceneObjectFromCatalog('suv_offroad', { x: 0, y: 0, z: 0 });
    if (!obj) return;
    obj.color = color;
    const rig = buildSceneObjectRig(obj);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    box.getSize(size);
    const maxDim = Math.max(size.x, size.y, size.z, 0.5);
    const fitScale = Math.min(1.5, Math.max(0.55, 4.8 / maxDim));
    rig.root.scale.setScalar(fitScale);
    const fitted = new THREE.Box3().setFromObject(rig.root);
    rig.root.position.y = -fitted.min.y + 0.08;
    hostContainer.add(rig.root);
    hostRig = rig;
  }

  function applySilhouetteMode(asSilhouette: boolean): void {
    if (currentIsSilhouette === asSilhouette) return;
    currentIsSilhouette = asSilhouette;
    if (customStand) customStand.setSilhouetteMode(asSilhouette);
    savedMaterials.forEach((origMat, mesh) => {
      mesh.material = asSilhouette ? silhouetteMat : origMat;
    });
  }

  function setActiveRound(round: ShadowQuizRound, groundY: number): void {
    stageCore.position.set(round.stopPos.x, groundY + 0.04, round.stopPos.z);
    stageCore.rotation.set(0, round.headingRotY, 0);
    // Position halo behind silhouette relative to approaching host & camera
    haloDisc.position.set(0, pedestalTopY + 3.05, -4.65);
    haloRim.position.copy(haloDisc.position);
    clearActor();
    currentAssetId = round.winner.assetId;
    currentAccentColor = new THREE.Color(round.winner.accentColor || '#38bdf8');
    currentIsSilhouette = true;

    if (round.winner.category === 'custom' && round.winner.customItemId) {
      const imgUrl = getCustomQuizImageUrl(round.winner.customItemId);
      customStand = createCustomImageStand(imgUrl, round.winner.accentColor);
      actorMount.add(customStand.group);
      return;
    }

    const sceneObj = createSceneObjectFromCatalog(round.winner.assetId, { x: 0, y: 0, z: 0 });
    if (!sceneObj) return;
    const rig = buildSceneObjectRig(sceneObj);
    currentRig = rig;
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);
    const maxSpan = Math.max(size.x, size.y, size.z, 0.5);
    const targetSpan = round.winner.category === 'character' ? 4.4 : round.winner.category === 'animal' ? 4.2 : 5.0;
    const fitScale = Math.max(0.5, Math.min(4.6, targetSpan / maxSpan));
    rig.root.scale.setScalar(fitScale);
    rig.root.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);
    rig.root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        savedMaterials.set(mesh, mesh.material);
        mesh.material = silhouetteMat;
      }
    });
    actorMount.add(rig.root);
  }

  function populateEpisode(plan: ShadowQuizEpisodePlan, groundSampler: (x: number, z: number) => number): void {
    ensureHostVehicle(plan.hostActorId, plan.hostColor);
    if (plan.rounds[0]) {
      setActiveRound(plan.rounds[0], groundSampler(plan.rounds[0].stopPos.x, plan.rounds[0].stopPos.z));
    }
  }

  function updateStageAndHost(
    round: ShadowQuizRound,
    drivePose: ShadowQuizDrivePose,
    turntablePose: ShadowQuizTurntablePose,
    groundSampler: (x: number, z: number) => number,
    clockSec: number,
    dt: number,
  ): void {
    // Update rotating turntable & silhouette/reveal
    turntable.rotation.y = turntablePose.rotationY;
    actorMount.position.y = pedestalTopY + 0.06 + turntablePose.bobY;
    actorMount.scale.setScalar(turntablePose.scalePulse);
    applySilhouetteMode(turntablePose.isSilhouette);
    if (currentRig?.propellers.length) {
      const spin = dt * (turntablePose.isSilhouette ? 6 : 16);
      for (const p of currentRig.propellers) p.rotation.y += spin;
    }
    if (currentRig?.mixer) currentRig.mixer.update(dt);

    ringMat.color.copy(turntablePose.isSilhouette ? amberCol : currentAccentColor);
    haloMat.color.copy(turntablePose.isSilhouette ? brightRevealCol : currentAccentColor);
    haloMat.opacity = turntablePose.isSilhouette ? 0.94 : 0.36;
    haloRimMat.color.copy(turntablePose.isSilhouette ? amberCol : currentAccentColor);
    coneMat.opacity = Math.min(0.72, (turntablePose.isSilhouette ? 0.28 : 0.44) + turntablePose.revealFlash * 0.25);
    coneMat.color.copy(turntablePose.isSilhouette ? brightRevealCol : currentAccentColor);
    stageKey.intensity = turntablePose.isSilhouette ? 10 : 38 + turntablePose.revealFlash * 18;

    // Drive host smoothly along curved map path and park BESIDE the turntable so camera stays 100% clear!
    const fx = -Math.sin(round.headingRotY);
    const fz = -Math.cos(round.headingRotY);
    const rx = -fz;
    const rz = fx;
    const hostStopX = round.stopPos.x - fx * 6.8 + rx * 9.2 * round.cameraSide;
    const hostStopZ = round.stopPos.z - fz * 6.8 + rz * 9.2 * round.cameraSide;
    const parkFaceYaw = Math.atan2(-(round.stopPos.x - hostStopX), -(round.stopPos.z - hostStopZ));

    let hx = hostStopX;
    let hz = hostStopZ;
    let targetYaw = parkFaceYaw;
    if (drivePose.trackT <= 1) {
      const t = Math.max(0, Math.min(1, drivePose.trackT));
      const u = 1 - t;
      hx = u * u * round.driveFromPos.x + 2 * u * t * round.curveCtrlPos.x + t * t * hostStopX;
      hz = u * u * round.driveFromPos.z + 2 * u * t * round.curveCtrlPos.z + t * t * hostStopZ;
      const tx = 2 * u * (round.curveCtrlPos.x - round.driveFromPos.x) + 2 * t * (hostStopX - round.curveCtrlPos.x);
      const tz = 2 * u * (round.curveCtrlPos.z - round.driveFromPos.z) + 2 * t * (hostStopZ - round.curveCtrlPos.z);
      const tanYaw = Math.hypot(tx, tz) > 0.05 ? Math.atan2(-tx, -tz) : parkFaceYaw;
      const blend = t > 0.65 ? (t - 0.65) / 0.35 : 0;
      targetYaw = lerpAngleRad(tanYaw, parkFaceYaw, blend * blend);
    } else {
      const t = Math.max(0, Math.min(1, drivePose.trackT - 1));
      const u = 1 - t;
      const p1x = round.stopPos.x + rx * 14 * round.cameraSide - fx * 3;
      const p1z = round.stopPos.z + rz * 14 * round.cameraSide - fz * 3;
      hx = u * u * hostStopX + 2 * u * t * p1x + t * t * round.exitPos.x;
      hz = u * u * hostStopZ + 2 * u * t * p1z + t * t * round.exitPos.z;
      const tx = 2 * u * (p1x - hostStopX) + 2 * t * (round.exitPos.x - p1x);
      const tz = 2 * u * (p1z - hostStopZ) + 2 * t * (round.exitPos.z - p1z);
      targetYaw = Math.hypot(tx, tz) > 0.05 ? Math.atan2(-tx, -tz) : round.headingRotY;
    }
    const safeDt = Math.max(0.001, Math.min(0.05, dt));
    smoothHostYaw = hostYawInit ? lerpAngleRad(smoothHostYaw, targetYaw, 1 - Math.exp(-5.2 * safeDt)) : targetYaw;
    hostYawInit = true;
    const hGy = groundSampler(hx, hz);
    const bounce = !drivePose.stoppedAtStage && drivePose.speedNorm > 0.05 ? Math.abs(Math.sin(clockSec * 7.5)) * 0.04 : 0;
    hostContainer.position.set(hx, hGy + bounce, hz);
    hostContainer.rotation.set(0, smoothHostYaw, 0);
    hostWorldPos.copy(hostContainer.position);

    if (hostRig && !drivePose.stoppedAtStage && drivePose.speedNorm > 0.05) {
      hostRig.wheels.forEach((w) => { w.rotation.x += drivePose.speedNorm * 7.2 * safeDt; });
      hostRig.limbs.forEach((l, i) => { l.rotation.x = Math.sin(clockSec * 8 + i * Math.PI) * 0.45 * drivePose.speedNorm; });
    }
  }

  function getSubjectWorldPos(): THREE.Vector3 {
    actorMount.getWorldPosition(worldPos);
    worldPos.y += 1.6;
    return worldPos;
  }

  function dispose(): void {
    clearActor();
    clearHost();
    pedBaseGeo.dispose(); pedBaseMat.dispose(); pedTopGeo.dispose(); pedTopMat.dispose();
    ringGeo.dispose(); ringMat.dispose(); haloGeo.dispose(); haloMat.dispose();
    haloRimGeo.dispose(); haloRimMat.dispose();
    coneTex.dispose(); coneGeo.dispose(); coneMat.dispose(); silhouetteMat.dispose();
  }

  return {
    root, populateEpisode, setActiveRound, updateStageAndHost,
    getSubjectWorldPos, getHostWorldPos: () => hostWorldPos.clone(),
    getHostMeta: () => ({ assetId: hostAssetId, isCharacter: CHARACTER_HOST_IDS.has(hostAssetId) }),
    clearActor: () => { clearActor(); clearHost(); }, dispose,
  };
}
