import * as THREE from 'three';
import { createSceneObjectFromCatalog } from '../sim/catalog.ts';
import type { ShadowQuizCandidate, ShadowQuizTurntablePose } from '../sim/shadowQuiz/index.ts';
import { buildSceneObjectRig, type ModelRig } from './models.ts';
import {
  createShadowQuizBackdropTexture,
  createShadowQuizConeTexture,
  createShadowQuizFloorTexture,
} from './shadowQuizBackdrop.ts';

/** High sky-studio elevation so no map terrain, props, or tunnels can bleed inside the dome. */
const STUDIO_ELEVATION_Y = 220;

export function createShadowQuizStage() {
  const root = new THREE.Group();
  root.name = 'shadow_quiz_stage';
  root.visible = false;

  const pedestalHeight = 0.72;
  const pedestalTopY = pedestalHeight;

  const stageCore = new THREE.Group();
  stageCore.position.set(0, STUDIO_ELEVATION_Y, 0);
  root.add(stageCore);

  let backdropTex = createShadowQuizBackdropTexture('#38bdf8');
  const backdropMat = new THREE.MeshBasicMaterial({ map: backdropTex, side: THREE.BackSide, fog: false });
  const backdropGeo = new THREE.SphereGeometry(22, 32, 20);
  const backdropDome = new THREE.Mesh(backdropGeo, backdropMat);
  backdropDome.position.set(0, 5, 0);
  stageCore.add(backdropDome);

  const floorTex = createShadowQuizFloorTexture();
  const floorGeo = new THREE.CircleGeometry(22.2, 48);
  const floorMat = new THREE.MeshBasicMaterial({ map: floorTex, fog: false });
  const floorMesh = new THREE.Mesh(floorGeo, floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.position.y = 0.02;
  stageCore.add(floorMesh);

  const turntable = new THREE.Group();
  stageCore.add(turntable);

  const pedBaseGeo = new THREE.CylinderGeometry(3.85, 4.35, pedestalHeight, 36);
  const pedBaseMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.35 });
  const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
  pedBase.position.y = pedestalHeight * 0.5;
  turntable.add(pedBase);

  const pedTopGeo = new THREE.CylinderGeometry(3.55, 3.65, 0.08, 36);
  const pedTopMat = new THREE.MeshStandardMaterial({
    color: '#f8fafc', roughness: 0.28, metalness: 0.08, emissive: '#fef3c7', emissiveIntensity: 0.12,
  });
  const pedTop = new THREE.Mesh(pedTopGeo, pedTopMat);
  pedTop.position.y = pedestalTopY + 0.02;
  turntable.add(pedTop);

  const ringGeo = new THREE.TorusGeometry(3.82, 0.13, 10, 48);
  const ringMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', fog: false });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.rotation.x = Math.PI / 2;
  ringMesh.position.y = pedestalTopY + 0.04;
  turntable.add(ringMesh);

  const coneTex = createShadowQuizConeTexture();
  const coneGeo = new THREE.CylinderGeometry(1.15, 4.6, 13.5, 28, 1, true);
  const coneMat = new THREE.MeshBasicMaterial({
    color: '#fef9c3', map: coneTex, transparent: true, opacity: 0.42, side: THREE.DoubleSide,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  });
  const spotlightCone = new THREE.Mesh(coneGeo, coneMat);
  spotlightCone.position.y = pedestalTopY + 6.75;
  stageCore.add(spotlightCone);

  const stageKey = new THREE.PointLight('#ffffff', 28, 30, 1.4);
  stageKey.position.set(4.5, 7.5, 6.5);
  stageCore.add(stageKey);

  // High-contrast solid obsidian black silhouette material for mobile 9:16 readability
  const silhouetteMat = new THREE.MeshBasicMaterial({ color: '#06090f', fog: false });

  const actorMount = new THREE.Group();
  actorMount.position.set(0, pedestalTopY + 0.06, 0);
  turntable.add(actorMount);

  let currentRig: ModelRig | null = null;
  let currentAssetId: string | null = null;
  let currentIsSilhouette = true;
  let currentAccentColor = new THREE.Color('#38bdf8');
  const savedMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();
  const worldPos = new THREE.Vector3();
  const amberCol = new THREE.Color('#f59e0b');
  const neutralFloorCol = new THREE.Color('#e2e8f0');
  const brightRevealCol = new THREE.Color('#ffffff');

  function clearActor(): void {
    if (currentRig) {
      savedMaterials.forEach((origMat, mesh) => { mesh.material = origMat; });
      savedMaterials.clear();
      actorMount.remove(currentRig.root);
      currentRig = null;
    }
    currentAssetId = null;
  }

  function applySilhouetteMode(asSilhouette: boolean): void {
    if (!currentRig || currentIsSilhouette === asSilhouette) return;
    currentIsSilhouette = asSilhouette;
    savedMaterials.forEach((origMat, mesh) => {
      mesh.material = asSilhouette ? silhouetteMat : origMat;
    });
  }

  function populateRound(candidate: ShadowQuizCandidate, _groundY = 0): void {
    stageCore.position.set(0, STUDIO_ELEVATION_Y, 0);
    if (currentAssetId === candidate.assetId && currentRig) {
      currentIsSilhouette = false;
      applySilhouetteMode(true);
      return;
    }
    clearActor();
    currentAssetId = candidate.assetId;
    currentAccentColor = new THREE.Color(candidate.accentColor || '#38bdf8');

    const sceneObj = createSceneObjectFromCatalog(candidate.assetId, { x: 0, y: 0, z: 0 });
    if (!sceneObj) return;
    const rig = buildSceneObjectRig(sceneObj);
    currentRig = rig;

    rig.root.position.set(0, 0, 0);
    rig.root.rotation.set(0, 0, 0);
    rig.root.scale.setScalar(1);
    rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(rig.root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxSpan = Math.max(size.x, size.y, size.z, 0.5);
    const targetSpan = candidate.category === 'character' ? 3.8 : candidate.category === 'animal' ? 3.6 : 4.5;
    const fitScale = Math.max(0.45, Math.min(4.2, targetSpan / maxSpan));
    rig.root.scale.setScalar(fitScale);
    rig.root.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);

    savedMaterials.clear();
    rig.root.traverse((node) => {
      const mesh = node as THREE.Mesh;
      if (mesh.isMesh && mesh.material) {
        savedMaterials.set(mesh, mesh.material);
        mesh.material = silhouetteMat;
      }
    });
    currentIsSilhouette = true;
    actorMount.add(rig.root);

    const nextTex = createShadowQuizBackdropTexture(candidate.accentColor || '#60a5fa');
    backdropMat.map = nextTex;
    backdropMat.needsUpdate = true;
    backdropTex.dispose();
    backdropTex = nextTex;
  }

  function updatePose(pose: ShadowQuizTurntablePose, dt: number): void {
    turntable.rotation.y = pose.rotationY;
    actorMount.position.y = pedestalTopY + 0.06 + pose.bobY;
    actorMount.scale.setScalar(pose.scalePulse);
    applySilhouetteMode(pose.isSilhouette);

    if (currentRig) {
      if (currentRig.propellers.length > 0) {
        const spin = dt * (pose.isSilhouette ? 6 : 16);
        for (const p of currentRig.propellers) p.rotation.y += spin;
      }
      if (currentRig.mixer) currentRig.mixer.update(dt);
    }

    ringMat.color.copy(pose.isSilhouette ? amberCol : currentAccentColor);
    const baseOpacity = pose.isSilhouette ? 0.34 : 0.48;
    coneMat.opacity = Math.min(0.75, baseOpacity + pose.revealFlash * 0.25);
    coneMat.color.copy(pose.isSilhouette ? brightRevealCol : currentAccentColor);
    floorMat.color.copy(neutralFloorCol).lerp(brightRevealCol, pose.revealFlash * 0.35);
    stageKey.intensity = pose.isSilhouette ? 8 : 34 + pose.revealFlash * 20;
  }

  function getSubjectWorldPos(): THREE.Vector3 {
    actorMount.getWorldPosition(worldPos);
    worldPos.y += 1.6;
    return worldPos;
  }

  function dispose(): void {
    clearActor();
    backdropTex.dispose();
    backdropGeo.dispose();
    backdropMat.dispose();
    floorTex.dispose();
    floorGeo.dispose();
    floorMat.dispose();
    pedBaseGeo.dispose();
    pedBaseMat.dispose();
    pedTopGeo.dispose();
    pedTopMat.dispose();
    ringGeo.dispose();
    ringMat.dispose();
    coneTex.dispose();
    coneGeo.dispose();
    coneMat.dispose();
    silhouetteMat.dispose();
  }

  return { root, populateRound, updatePose, getSubjectWorldPos, clearActor, dispose };
}
