import * as THREE from 'three';
import { createCountingDropState } from '../../sim/studioPro.ts';
import type { SceneObject } from '../../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';

export function createEduStageProps(
  scene: THREE.Scene,
  isSoftwareGl: boolean,
  getCartoonEyes: () => boolean,
) {
  const eyeRigMap = new Map<
    string,
    { group: THREE.Group; leftPupil: THREE.Mesh; rightPupil: THREE.Mesh; blinkTimer: number; nextBlink: number }
  >();

  const attachCartoonEyes = (entry: { rig: ModelRig; meta: SceneObject }) => {
    if (eyeRigMap.has(entry.meta.id)) return eyeRigMap.get(entry.meta.id)!;
    const g = new THREE.Group();
    const hz = Math.max(1.2, entry.meta.halfExtents.z * 0.72);
    const hy = Math.max(1.18, entry.meta.halfExtents.y * 0.98);
    g.position.set(0, hy, hz);
    const scleraGeo = new THREE.SphereGeometry(0.36, 12, 10);
    const scleraMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
    const pupilGeo = new THREE.SphereGeometry(0.18, 10, 8);
    const pupilMat = new THREE.MeshBasicMaterial({ color: '#0f172a' });
    const shineGeo = new THREE.SphereGeometry(0.06, 8, 6);
    const shineMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });

    const leftEye = new THREE.Mesh(scleraGeo, scleraMat);
    leftEye.position.set(-0.48, 0, 0);
    leftEye.scale.set(1, 1.18, 0.55);
    const leftPupil = new THREE.Mesh(pupilGeo, pupilMat);
    leftPupil.position.set(0, 0, 0.25);
    const lShine = new THREE.Mesh(shineGeo, shineMat);
    lShine.position.set(0.07, 0.08, 0.14);
    leftPupil.add(lShine);
    leftEye.add(leftPupil);

    const rightEye = new THREE.Mesh(scleraGeo, scleraMat);
    rightEye.position.set(0.48, 0, 0);
    rightEye.scale.set(1, 1.18, 0.55);
    const rightPupil = new THREE.Mesh(pupilGeo, pupilMat);
    rightPupil.position.set(0, 0, 0.25);
    const rShine = new THREE.Mesh(shineGeo, shineMat);
    rShine.position.set(0.07, 0.08, 0.14);
    rightPupil.add(rShine);
    rightEye.add(rightPupil);

    g.add(leftEye, rightEye);
    g.visible = getCartoonEyes();
    entry.rig.bodyGroup.add(g);
    const rec = { group: g, leftPupil, rightPupil, blinkTimer: 0, nextBlink: 1.8 + Math.random() * 2.5 };
    eyeRigMap.set(entry.meta.id, rec);
    return rec;
  };

  const countingTowerGroup = new THREE.Group();
  const towerBaseMeta: SceneObject = {
    id: '__counting_tower__', name: 'Menara Hitung', assetId: 'counting_tower',
    category: 'dekorasi', interaction: 'decor', position: { x: 10, y: 0, z: 6 },
    rotationY: 0, scale: 1, halfExtents: { x: 2.2, y: 6.2, z: 2.2 },
    color: '#38bdf8', mass: 1600, maxSpeed: 0, visible: true, isMainVehicle: false, waypoints: [],
  };
  countingTowerGroup.add(buildSceneObjectRig(towerBaseMeta).root);
  countingTowerGroup.position.set(10, 0, 6);
  countingTowerGroup.visible = false;
  scene.add(countingTowerGroup);

  const countingBallPalette = ['#ef4444', '#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7'];
  const makeNumberTexture = (n: number, bg: string) => {
    const cv = document.createElement('canvas');
    cv.width = 128; cv.height = 128;
    const ctx2 = cv.getContext('2d');
    if (ctx2) {
      ctx2.fillStyle = bg; ctx2.fillRect(0, 0, 128, 128);
      ctx2.fillStyle = '#ffffff'; ctx2.beginPath(); ctx2.arc(64, 64, 42, 0, Math.PI * 2); ctx2.fill();
      ctx2.fillStyle = '#0f172a'; ctx2.font = 'bold 54px sans-serif';
      ctx2.textAlign = 'center'; ctx2.textBaseline = 'middle';
      ctx2.fillText(String(n), 64, 68);
    }
    return new THREE.CanvasTexture(cv);
  };
  const countBallGeo = new THREE.SphereGeometry(0.68, 16, 14);
  const countingBalls: { mesh: THREE.Mesh; y: number; vy: number; tx: number; tz: number; targetY: number; active: boolean }[] = [];
  for (let i = 1; i <= 20; i++) {
    const bm = new THREE.Mesh(
      countBallGeo,
      new THREE.MeshStandardMaterial({
        map: makeNumberTexture(i, countingBallPalette[(i - 1) % countingBallPalette.length]),
        roughness: 0.25, metalness: 0.05,
      }),
    );
    bm.visible = false;
    bm.castShadow = !isSoftwareGl;
    countingTowerGroup.add(bm);
    const angle = (i * 2.399) % (Math.PI * 2);
    const ring = i <= 7 ? 0.95 : i <= 14 ? 1.05 : 0.72;
    countingBalls.push({
      mesh: bm, y: 13.5, vy: 0, tx: Math.cos(angle) * ring, tz: Math.sin(angle) * ring,
      targetY: 1.25 + Math.floor((i - 1) / 4) * 1.12, active: false,
    });
  }
  const countingState = createCountingDropState(false);

  const rescueGroup = new THREE.Group();
  const strandedRig = buildSceneObjectRig({
    ...towerBaseMeta, id: '__rescue_suv__', assetId: 'suv_offroad', name: 'SUV',
    category: 'kendaraan', interaction: 'vehicle', color: '#facc15',
  });
  const rescuerRig = buildSceneObjectRig({
    ...towerBaseMeta, id: '__rescue_truck__', assetId: 'dump_truck', name: 'Rescue Truck',
    category: 'kendaraan', interaction: 'vehicle', color: '#ef4444',
  });
  const rescueBeacon = new THREE.Mesh(
    new THREE.SphereGeometry(0.42, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#38bdf8' }),
  );
  rescueBeacon.position.set(0, 3.65, 1.2);
  rescuerRig.root.add(rescueBeacon);
  const winchGeo = new THREE.BufferGeometry().setFromPoints([
    new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 1, 0),
  ]);
  const winchLine = new THREE.Line(winchGeo, new THREE.LineBasicMaterial({ color: '#fde047', linewidth: 3 }));
  winchLine.visible = false;
  rescueGroup.add(strandedRig.root, rescuerRig.root, winchLine);
  rescueGroup.visible = false;
  scene.add(rescueGroup);

  return {
    eyeRigMap, attachCartoonEyes, towerBaseMeta, countingTowerGroup, countingBalls,
    initialCountingState: countingState, rescueGroup, strandedRig, rescuerRig,
    rescueBeacon, winchGeo, winchLine,
  };
}
