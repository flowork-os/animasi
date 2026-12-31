import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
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
import type { AdBillboardRig } from './variants.ts';

export interface OverheadGantryOptions {
  /** Center-to-leg distance in meters; both legs sit OUTSIDE the road/track at +-poleHalfSpan. */
  poleHalfSpan: number;
  /** Clear height in meters from the center ground plane to the bottom edge of the sign cabinet. */
  clearanceY: number;
  /** Sign face width in meters (centered on the gantry truss). */
  boardW?: number;
  /** Sign face height in meters. */
  boardH?: number;
  /** Optional individual leg drop below y=0 when mounted on sloped terrain (left, right). */
  leftFootYOffset?: number;
  rightFootYOffset?: number;
  doubleSided?: boolean;
}

/**
 * Single centered overhead steel-truss sponsor gantry spanning cleanly over a road or domino lane.
 * Both pillar legs and concrete footings sit strictly OUTSIDE the active driving/toppling corridor
 * so vehicles and dominoes never clip or collide with the sign supports, while keeping the banner
 * dead-center in both 9:16 vertical Shorts and 16:9 desktop framing.
 */
export function createOverheadGantryRig(
  item: AdBillboardItem,
  opts: OverheadGantryOptions,
): AdBillboardRig {
  const poleHalfSpan = Math.max(5.2, opts.poleHalfSpan);
  const clearanceY = Math.max(4.6, opts.clearanceY);
  const maxBoardW = Math.max(6.8, poleHalfSpan * 2 - 2.2);
  const boardW = Math.min(maxBoardW, Math.max(6.8, opts.boardW ?? 10.6));
  const boardH = Math.max(2.8, Math.min(5.2, opts.boardH ?? 4.0));
  const doubleSided = opts.doubleSided !== false;
  const depth = 0.68;

  const group = new THREE.Group();
  group.name = `ad_overhead_gantry_${item.id}`;
  group.rotation.order = 'YXZ';

  const steelMat = acquireSteelMat();
  const footingMat = acquireFootingMat();
  const trimMat = acquireTrimMat(item.frameColor);
  const backPlateMat = acquireBackMat(item.bgColor);
  const sharedScreen = acquireSharedScreen(item);

  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xfacc15,
    roughness: 0.45,
    metalness: 0.25,
  });

  const disposedGeos: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposedGeos.push(g);
    return g;
  };

  const beamY = clearanceY - 0.18;
  const topY = clearanceY + boardH + 0.58;
  const boardCenterY = clearanceY + boardH * 0.5;
  const totalSpan = poleHalfSpan * 2;

  // Two wide outer truss legs planted solidly on concrete footings outside the lane
  const footGeo = trackGeo(new THREE.BoxGeometry(1.55, 0.55, 1.55));
  const collarGeo = trackGeo(new THREE.BoxGeometry(0.95, 0.42, 0.95));
  const postRadius = 0.26;
  const rungGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.96));
  const capGeo = trackGeo(new THREE.BoxGeometry(0.75, 0.22, 1.18));

  const legs: Array<{ side: -1 | 1; footY: number }> = [
    { side: -1, footY: opts.leftFootYOffset ?? 0 },
    { side: 1, footY: opts.rightFootYOffset ?? 0 },
  ];

  for (const { side, footY } of legs) {
    const x = side * poleHalfSpan;
    const baseY = Math.min(0, footY) - 0.25;
    const legH = Math.max(2.0, topY - baseY);
    const postGeo = trackGeo(new THREE.CylinderGeometry(postRadius, postRadius * 1.18, legH, 10));

    for (const zOff of [-0.42, 0.42]) {
      const post = new THREE.Mesh(postGeo, steelMat);
      post.position.set(x, baseY + legH * 0.5, zOff);
      post.castShadow = true;
      post.receiveShadow = true;
      group.add(post);
    }

    // Concrete foundation pedestal anchored directly on local terrain
    const foot = new THREE.Mesh(footGeo, footingMat);
    foot.position.set(x, footY + 0.18, 0);
    foot.receiveShadow = true;
    group.add(foot);

    // High-visibility safety collar near ground level
    const collar = new THREE.Mesh(collarGeo, hazardMat);
    collar.position.set(x, footY + 0.72, 0);
    group.add(collar);

    // Horizontal ladder rungs linking the twin leg tubes
    const rungStep = 1.6;
    for (let y = footY + 1.5; y < topY - 0.4; y += rungStep) {
      const rung = new THREE.Mesh(rungGeo, steelMat);
      rung.position.set(x, y, 0);
      group.add(rung);
    }

    // Decorative top cap
    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.set(x, topY + 0.08, 0);
    group.add(cap);
  }

  // Horizontal overhead truss bridge (lower chord, upper chord, and diagonal braces)
  const chordGeo = trackGeo(new THREE.BoxGeometry(totalSpan + 0.75, 0.26, 0.88));
  const lowerChord = new THREE.Mesh(chordGeo, steelMat);
  lowerChord.position.set(0, beamY, 0);
  lowerChord.castShadow = true;
  group.add(lowerChord);

  const upperChord = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(totalSpan + 0.75, 0.22, 0.76)),
    steelMat,
  );
  upperChord.position.set(0, topY - 0.18, 0);
  upperChord.castShadow = true;
  group.add(upperChord);

  // Side diagonal gusset braces between legs and lower chord for an authentic highway gantry silhouette
  const gussetLen = 2.6;
  const gussetGeo = trackGeo(new THREE.BoxGeometry(gussetLen, 0.16, 0.28));
  for (const side of [-1, 1]) {
    const g = new THREE.Mesh(gussetGeo, steelMat);
    g.position.set(side * (poleHalfSpan - 0.92), beamY - 0.92, 0);
    g.rotation.z = side * (Math.PI * 0.25);
    group.add(g);
  }

  // Centered truss vertical struts flanking the sign cabinet
  const strutCount = Math.max(4, Math.floor(totalSpan / 3.2));
  const strutH = topY - 0.18 - beamY;
  const strutGeo = trackGeo(new THREE.BoxGeometry(0.14, strutH, 0.16));
  for (let i = 1; i < strutCount; i++) {
    const sx = -poleHalfSpan + (i / strutCount) * totalSpan;
    if (Math.abs(sx) < boardW * 0.5 + 0.35) continue;
    const strut = new THREE.Mesh(strutGeo, steelMat);
    strut.position.set(sx, beamY + strutH * 0.5, 0);
    group.add(strut);
  }

  // Centered illuminated billboard cabinet suspended cleanly above the corridor
  const cabinet = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(boardW + 0.54, boardH + 0.54, depth)),
    steelMat,
  );
  cabinet.position.set(0, boardCenterY, 0);
  cabinet.castShadow = true;
  cabinet.receiveShadow = true;
  group.add(cabinet);

  const trimGeo = trackGeo(new THREE.BoxGeometry(boardW + 0.74, 0.22, depth + 0.14));
  const topTrim = new THREE.Mesh(trimGeo, trimMat);
  topTrim.position.set(0, boardCenterY + boardH * 0.5 + 0.27, 0);
  const botTrim = new THREE.Mesh(trimGeo, trimMat);
  botTrim.position.set(0, boardCenterY - boardH * 0.5 - 0.27, 0);
  group.add(topTrim, botTrim);

  // Subtle top spotlight arms for stadium/highway look
  const armGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.12, 0.72));
  const lampGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.11, 0.22));
  const lightSideList = doubleSided ? [-1, 1] : [1];
  for (const lz of lightSideList) {
    for (const lx of [-boardW * 0.32, 0, boardW * 0.32]) {
      const arm = new THREE.Mesh(armGeo, steelMat);
      arm.position.set(lx, boardCenterY + boardH * 0.5 + 0.44, lz * (depth * 0.5 + 0.28));
      const lamp = new THREE.Mesh(lampGeo, trimMat);
      lamp.position.set(lx, boardCenterY + boardH * 0.5 + 0.4, lz * (depth * 0.5 + 0.6));
      group.add(arm, lamp);
    }
  }

  // Double-sided textured sponsor screen using the app's shared screen cache
  const screenGeo = trackGeo(new THREE.PlaneGeometry(boardW, boardH));
  const frontBack = new THREE.Mesh(screenGeo, backPlateMat);
  frontBack.position.set(0, boardCenterY, depth * 0.5 + 0.03);
  const frontMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
  frontMesh.position.set(0, boardCenterY, depth * 0.5 + 0.05);
  frontMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
  group.add(frontBack, frontMesh);

  let backMesh: THREE.Mesh | null = null;
  if (doubleSided) {
    const rearBack = new THREE.Mesh(screenGeo, backPlateMat);
    rearBack.position.set(0, boardCenterY, -(depth * 0.5 + 0.03));
    rearBack.rotation.y = Math.PI;
    backMesh = new THREE.Mesh(screenGeo, sharedScreen.mat);
    backMesh.position.set(0, boardCenterY, -(depth * 0.5 + 0.05));
    backMesh.rotation.y = Math.PI;
    backMesh.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    group.add(rearBack, backMesh);
  }

  const onScaleUpdate = (sx: number, sy: number) => {
    frontMesh.scale.set(sx, sy, 1);
    if (backMesh) backMesh.scale.set(sx, sy, 1);
  };
  sharedScreen.listeners.add(onScaleUpdate);

  let disposed = false;
  return {
    group,
    item,
    collider: {
      halfW: poleHalfSpan + 0.78,
      halfD: 0.85,
      boardCenterY,
      boardW,
      boardH,
      maxY: topY + 0.2,
      thickness: depth,
    },
    setLitBoost(nf) {
      const c = Math.max(0, Math.min(1, nf));
      sharedScreen.mat.emissiveIntensity = 0.44 + c * 0.62;
      trimMat.emissiveIntensity = 0.72 + c * 1.1;
    },
    dispose() {
      if (disposed) return;
      disposed = true;
      sharedScreen.listeners.delete(onScaleUpdate);
      releaseSharedScreen(sharedScreen);
      releaseTrimMat(item.frameColor);
      releaseBackMat(item.bgColor);
      releaseSteelMat();
      releaseFootingMat();
      hazardMat.dispose();
      disposedGeos.forEach((g) => g.dispose());
    },
  };
}
