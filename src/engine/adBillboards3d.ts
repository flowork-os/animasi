import * as THREE from 'three';
import {
  AD_STYLE_DIMS,
  computeOverheadArchMetrics,
  getAdBillboardCollider,
  type AdBillboardItem,
} from '../sim/adBillboards.ts';
import {
  SHORTS_ROAD_DECAL_D_M,
  SHORTS_ROAD_DECAL_W_M,
  type AdPlacementKind,
} from '../sim/adPlatform.ts';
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
} from './adBillboards/cache.ts';
import {
  createRoadDecalRig,
  createShortsGateRig,
  type AdBillboardRig,
} from './adBillboards/variants.ts';

export type { AdBillboardRig } from './adBillboards/variants.ts';

export function createAdBillboardRig(
  item: AdBillboardItem,
  doubleSided = true,
  overhead = false,
  placementKind: AdPlacementKind = 'side',
  decalW = SHORTS_ROAD_DECAL_W_M,
  decalD = SHORTS_ROAD_DECAL_D_M,
): AdBillboardRig {
  if (placementKind === 'road_decal') return createRoadDecalRig(item, decalW, decalD);
  if (placementKind === 'shorts_gate') return createShortsGateRig(item, doubleSided);

  const d = AD_STYLE_DIMS[item.style] ?? AD_STYLE_DIMS.billboard;
  const sc = Math.max(0.65, Math.min(1.65, item.scale || 1));
  const arch = overhead ? computeOverheadArchMetrics(item) : null;
  const effElevY = arch ? arch.elevLocal : d.elevationY;
  const baseCollider = getAdBillboardCollider(item.style, sc);
  const collider = arch
    ? {
        ...baseCollider,
        halfW: Math.max(baseCollider.halfW, arch.poleHalfSpanWorld + 0.45),
        boardCenterY: (effElevY + d.boardH * 0.5) * sc,
        maxY: (effElevY + d.boardH) * sc,
      }
    : baseCollider;

  const group = new THREE.Group();
  group.name = `ad_billboard_${item.id}`;
  group.rotation.order = 'YXZ';

  const steelMat = acquireSteelMat();
  const footingMat = acquireFootingMat();
  const trimMat = acquireTrimMat(item.frameColor);
  const backPlateMat = acquireBackMat(item.bgColor);
  const sharedScreen = acquireSharedScreen(item);

  const boardCenterY = effElevY + d.boardH * 0.5;
  const bodyScaleGrp = new THREE.Group();
  bodyScaleGrp.scale.setScalar(sc);
  group.add(bodyScaleGrp);

  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => { disposedGeos.push(g); return g; };

  if (overhead || item.style === 'billboard') {
    const poleX = arch ? arch.poleLocalX : d.boardW * 0.31;
    const poleH = effElevY + 0.35;
    const poleGeo = trackGeo(new THREE.CylinderGeometry(0.28, 0.36, poleH, 8));
    const footGeo = trackGeo(new THREE.BoxGeometry(1.15, 0.35, 1.15));
    for (const side of [-1, 1]) {
      const pole = new THREE.Mesh(poleGeo, steelMat);
      pole.position.set(side * poleX, poleH * 0.5, 0); pole.receiveShadow = true; bodyScaleGrp.add(pole);
      const foot = new THREE.Mesh(footGeo, footingMat);
      foot.position.set(side * poleX, 0.17, 0); bodyScaleGrp.add(foot);
    }
    const ledge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.max(d.boardW + 0.5, poleX * 2 + 0.72), 0.22, 1.35)), steelMat);
    ledge.position.set(0, effElevY - 0.1, 0); bodyScaleGrp.add(ledge);
    const lampBarGeo = trackGeo(new THREE.BoxGeometry(0.18, 0.18, 0.9));
    const bulbGeo = trackGeo(new THREE.BoxGeometry(0.55, 0.12, 0.26));
    for (const lx of [-d.boardW * 0.3, 0, d.boardW * 0.3]) {
      const lampBar = new THREE.Mesh(lampBarGeo, steelMat); lampBar.position.set(lx, effElevY + d.boardH + 0.48, 0.55);
      const bulb = new THREE.Mesh(bulbGeo, trimMat); bulb.position.set(lx, effElevY + d.boardH + 0.42, 0.92);
      bodyScaleGrp.add(lampBar, bulb);
    }
  } else if (item.style === 'videotron') {
    const pedW = d.boardW * 0.46;
    const pedH = d.elevationY + 0.2;
    const ped = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pedW, pedH, 1.35)), steelMat);
    ped.position.set(0, pedH * 0.5, 0); ped.receiveShadow = true;
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(pedW + 1.4, 0.45, 2.0)), footingMat);
    plinth.position.set(0, 0.22, 0);
    bodyScaleGrp.add(ped, plinth);
  } else {
    const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(d.boardW + 0.8, 0.95, 1.5)), footingMat);
    plinth.position.set(0, 0.47, 0); bodyScaleGrp.add(plinth);
  }

  const cabinet = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(d.boardW + 0.55, d.boardH + 0.55, d.depth)), steelMat);
  cabinet.position.set(0, boardCenterY, 0); cabinet.receiveShadow = true; bodyScaleGrp.add(cabinet);
  const trimGeo = trackGeo(new THREE.BoxGeometry(d.boardW + 0.72, 0.2, (d.depth * 0.5 + 0.03) * 2));
  const topTrim = new THREE.Mesh(trimGeo, trimMat); topTrim.position.set(0, boardCenterY + d.boardH * 0.5 + 0.28, 0);
  const botTrim = new THREE.Mesh(trimGeo, trimMat); botTrim.position.set(0, boardCenterY - d.boardH * 0.5 - 0.28, 0);
  bodyScaleGrp.add(topTrim, botTrim);

  const screenGeo = trackGeo(new THREE.PlaneGeometry(d.boardW, d.boardH));
  const frontBack = new THREE.Mesh(screenGeo, backPlateMat); frontBack.position.set(0, boardCenterY, d.depth * 0.5 + 0.04);
  const frontMesh = new THREE.Mesh(screenGeo, sharedScreen.mat); frontMesh.position.set(0, boardCenterY, d.depth * 0.5 + 0.055);
  frontMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1); bodyScaleGrp.add(frontBack, frontMesh);

  let backMesh: THREE.Mesh | null = null;
  if (doubleSided) {
    const rearBack = new THREE.Mesh(screenGeo, backPlateMat); rearBack.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.04)); rearBack.rotation.y = Math.PI;
    backMesh = new THREE.Mesh(screenGeo, sharedScreen.mat); backMesh.position.set(0, boardCenterY, -(d.depth * 0.5 + 0.055));
    backMesh.rotation.y = Math.PI; backMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    bodyScaleGrp.add(rearBack, backMesh);
  }
  const onScaleUpdate = (sx: number, sy: number) => { frontMesh.scale.set(sx, sy, 1); if (backMesh) backMesh.scale.set(sx, sy, 1); };
  sharedScreen.listeners.add(onScaleUpdate);

  let disposed = false;
  return {
    group, item, collider,
    setLitBoost(nf) { const c = Math.max(0, Math.min(1, nf)); sharedScreen.mat.emissiveIntensity = 0.36 + c * 0.62; trimMat.emissiveIntensity = 0.65 + c * 1.1; },
    dispose() {
      if (disposed) return; disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate); releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor); releaseBackMat(item.bgColor); releaseSteelMat(); releaseFootingMat();
      disposedGeos.forEach((g) => g.dispose());
    },
  };
}
