import * as THREE from 'three';
import {
  computeShortsGateMetrics,
  type AdBillboardCollider,
  type AdBillboardItem,
} from '../../sim/adBillboards.ts';
import {
  acquireBackMat,
  acquireFootingMat,
  acquireSharedScreen,
  acquireSteelMat,
  acquireTrimMat,
  releaseBackMat,
  releaseFootingMat,
  releaseSharedScreen,
  releaseSteelMat,
  releaseTrimMat,
} from './cache.ts';

export interface AdBillboardRig {
  group: THREE.Group;
  item: AdBillboardItem;
  collider: AdBillboardCollider;
  dispose: () => void;
  setLitBoost: (nightFactor: number) => void;
}

export function createRoadDecalRig(item: AdBillboardItem, decalW: number, decalD: number): AdBillboardRig {
  const group = new THREE.Group();
  group.name = `ad_road_decal_${item.id}`;
  group.rotation.order = 'YXZ';
  const trimMat = acquireTrimMat(item.frameColor);
  const backPlateMat = acquireBackMat(item.bgColor);
  const sharedScreen = acquireSharedScreen(item);
  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { disposedGeos.push(g); return g; };

  const padGeo = trackGeo(new THREE.PlaneGeometry(decalW + 0.52, decalD + 0.52));
  padGeo.rotateX(-Math.PI / 2);
  const padMat = trimMat.clone();
  padMat.polygonOffset = true; padMat.polygonOffsetFactor = -1; padMat.polygonOffsetUnits = -1;
  const padMesh = new THREE.Mesh(padGeo, padMat);
  padMesh.position.y = 0.05;
  group.add(padMesh);

  const backGeo = trackGeo(new THREE.PlaneGeometry(decalW + 0.16, decalD + 0.16));
  backGeo.rotateX(-Math.PI / 2);
  const bgMat = backPlateMat.clone();
  bgMat.polygonOffset = true; bgMat.polygonOffsetFactor = -2; bgMat.polygonOffsetUnits = -2;
  const bgMesh = new THREE.Mesh(backGeo, bgMat);
  bgMesh.position.y = 0.065;
  group.add(bgMesh);

  const faceGeo = trackGeo(new THREE.PlaneGeometry(decalW, decalD));
  faceGeo.rotateX(-Math.PI / 2);
  const faceMesh = new THREE.Mesh(faceGeo, sharedScreen.mat);
  faceMesh.position.y = 0.085; faceMesh.renderOrder = 2;
  faceMesh.scale.set(sharedScreen.scaleX, 1, sharedScreen.scaleY);
  group.add(faceMesh);

  const onScaleUpdate = (sx: number, sy: number) => faceMesh.scale.set(sx, 1, sy);
  sharedScreen.listeners.add(onScaleUpdate);
  let disposed = false;
  return {
    group, item,
    collider: { halfW: decalW * 0.5, halfD: decalD * 0.5, boardCenterY: 0.085, boardW: decalW, boardH: decalD, maxY: 0.15, thickness: 0.05 },
    setLitBoost(nf) { const c = Math.max(0, Math.min(1, nf)); sharedScreen.mat.emissiveIntensity = 0.36 + c * 0.55; padMat.emissiveIntensity = 0.55 + c * 0.95; },
    dispose() {
      if (disposed) return; disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate); releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor); releaseBackMat(item.bgColor);
      padMat.dispose(); bgMat.dispose(); disposedGeos.forEach((g) => g.dispose());
    },
  };
}

export function createShortsGateRig(item: AdBillboardItem, doubleSided: boolean): AdBillboardRig {
  const gm = computeShortsGateMetrics(item);
  const group = new THREE.Group();
  group.name = `ad_shorts_gate_${item.id}`;
  group.rotation.order = 'YXZ';
  const steelMat = acquireSteelMat();
  const footingMat = acquireFootingMat();
  const trimMat = acquireTrimMat(item.frameColor);
  const backPlateMat = acquireBackMat(item.bgColor);
  const sharedScreen = acquireSharedScreen(item);
  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { disposedGeos.push(g); return g; };

  const poleH = gm.elevY + gm.boardH + 0.55;
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.32, poleH, 10));
  const footGeo = trackGeo(new THREE.BoxGeometry(1.05, 0.36, 1.05));
  const stripeGeo = trackGeo(new THREE.BoxGeometry(0.62, 0.18, 0.62));
  for (const side of [-1, 1]) {
    const pole = new THREE.Mesh(poleGeo, steelMat);
    pole.position.set(side * gm.poleHalfSpan, poleH * 0.5, 0); pole.receiveShadow = true; group.add(pole);
    const foot = new THREE.Mesh(footGeo, footingMat);
    foot.position.set(side * gm.poleHalfSpan, 0.18, 0); group.add(foot);
    for (const sy of [1.4, 2.8, 4.1]) {
      const stripe = new THREE.Mesh(stripeGeo, trimMat);
      stripe.position.set(side * gm.poleHalfSpan, sy, 0); group.add(stripe);
    }
  }

  const boardCenterY = gm.elevY + gm.boardH * 0.5;
  const depth = 0.62;
  const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gm.poleHalfSpan * 2 + 0.66, 0.28, 0.92)), steelMat);
  beam.position.set(0, gm.elevY - 0.14, 0); group.add(beam);
  const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gm.boardW + 0.48, gm.boardH + 0.48, depth)), steelMat);
  cabinet.position.set(0, boardCenterY, 0); group.add(cabinet);
  const trimGeo = trackGeo(new THREE.BoxGeometry(gm.boardW + 0.66, 0.22, depth + 0.1));
  const topTrim = new THREE.Mesh(trimGeo, trimMat); topTrim.position.set(0, boardCenterY + gm.boardH * 0.5 + 0.25, 0);
  const botTrim = new THREE.Mesh(trimGeo, trimMat); botTrim.position.set(0, boardCenterY - gm.boardH * 0.5 - 0.25, 0);
  group.add(topTrim, botTrim);

  const screenGeo = trackGeo(new THREE.PlaneGeometry(gm.boardW, gm.boardH));
  const frontBack = new THREE.Mesh(screenGeo, backPlateMat); frontBack.position.set(0, boardCenterY, depth * 0.5 + 0.03);
  const frontMesh = new THREE.Mesh(screenGeo, sharedScreen.mat); frontMesh.position.set(0, boardCenterY, depth * 0.5 + 0.048);
  frontMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1); group.add(frontBack, frontMesh);

  let backMesh: THREE.Mesh | null = null;
  if (doubleSided) {
    const rearBack = new THREE.Mesh(screenGeo, backPlateMat); rearBack.position.set(0, boardCenterY, -(depth * 0.5 + 0.03)); rearBack.rotation.y = Math.PI;
    backMesh = new THREE.Mesh(screenGeo, sharedScreen.mat); backMesh.position.set(0, boardCenterY, -(depth * 0.5 + 0.048));
    backMesh.rotation.y = Math.PI; backMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    group.add(rearBack, backMesh);
  }
  const onScaleUpdate = (sx: number, sy: number) => { frontMesh.scale.set(sx, sy, 1); if (backMesh) backMesh.scale.set(sx, sy, 1); };
  sharedScreen.listeners.add(onScaleUpdate);
  let disposed = false;
  return {
    group, item,
    collider: { halfW: gm.poleHalfSpan + 0.42, halfD: 0.72, boardCenterY, boardW: gm.boardW, boardH: gm.boardH, maxY: gm.elevY + gm.boardH + 0.55, thickness: 0.45 },
    setLitBoost(nf) { const c = Math.max(0, Math.min(1, nf)); sharedScreen.mat.emissiveIntensity = 0.42 + c * 0.62; trimMat.emissiveIntensity = 0.72 + c * 1.1; },
    dispose() {
      if (disposed) return; disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate); releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor); releaseBackMat(item.bgColor); releaseSteelMat(); releaseFootingMat();
      disposedGeos.forEach((g) => g.dispose());
    },
  };
}
