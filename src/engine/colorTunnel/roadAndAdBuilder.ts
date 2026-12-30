import * as THREE from 'three';
import {
  DEFAULT_EMPTY_WASH_AD_EMAIL,
  DEFAULT_EMPTY_WASH_AD_ITEM,
  type AdBillboardItem,
} from '../../sim/adBillboards.ts';
import {
  colorHeadingForward,
  sampleHermiteSegment,
  type ColorEpisodePlan,
} from '../../sim/colorMode/index.ts';
import {
  acquireBackMat,
  acquireSharedScreen,
  acquireSteelMat,
  acquireTrimMat,
  releaseBackMat,
  releaseSharedScreen,
  releaseSteelMat,
  releaseTrimMat,
} from '../adBillboards/cache.ts';

export interface AttachedAdBillboard {
  group: THREE.Group;
  dispose: () => void;
}

const FALLBACK_TUNNEL_AD_ITEM: AdBillboardItem = {
  ...DEFAULT_EMPTY_WASH_AD_ITEM,
  id: 'color_tunnel_sponsor_slot',
  text: 'ADVERTISE HERE',
  subtext: DEFAULT_EMPTY_WASH_AD_EMAIL,
};

/**
 * Picks the ad billboard creative for a given tunnel station, rotating across
 * all user-uploaded/active ads so every tunnel earns impressions.
 */
export function resolveTunnelAdItem(
  items: readonly AdBillboardItem[] | undefined,
  slotIndex: number,
): AdBillboardItem {
  if (items && items.length > 0) {
    return items[slotIndex % items.length];
  }
  return FALLBACK_TUNNEL_AD_ITEM;
}

/**
 * Attaches a sleek double-sided Reklame billboard squarely atop a paint tunnel canopy
 * so every single tunnel showcases a monetizable ad inside both 16:9 and 9:16 Shorts.
 */
export function attachTunnelAdBillboard(
  parent: THREE.Group,
  adItem: AdBillboardItem,
  baseY: number,
): AttachedAdBillboard {
  const group = new THREE.Group();
  group.name = `color_tunnel_ad_${adItem.id}`;
  group.position.set(0, baseY, 0);

  const boardW = 9.4;
  const boardH = 4.4;
  const depth = 0.56;
  const centerY = boardH * 0.5 + 0.85;

  const steelMat = acquireSteelMat();
  const trimMat = acquireTrimMat(adItem.frameColor || '#fbbf24');
  const backMat = acquireBackMat(adItem.bgColor || '#0f172a');
  const sharedScreen = acquireSharedScreen(adItem);

  const geos: THREE.BufferGeometry[] = [];
  const track = <T extends THREE.BufferGeometry>(g: T): T => {
    geos.push(g);
    return g;
  };

  const strutGeo = track(new THREE.BoxGeometry(0.46, 0.95, 0.46));
  for (const sx of [-3.1, 3.1]) {
    const strut = new THREE.Mesh(strutGeo, steelMat);
    strut.position.set(sx, 0.45, 0);
    group.add(strut);
  }

  const cabinet = new THREE.Mesh(track(new THREE.BoxGeometry(boardW + 0.5, boardH + 0.5, depth)), steelMat);
  cabinet.position.set(0, centerY, 0);
  group.add(cabinet);

  const trimGeo = track(new THREE.BoxGeometry(boardW + 0.68, 0.22, depth + 0.14));
  const topTrim = new THREE.Mesh(trimGeo, trimMat);
  topTrim.position.set(0, centerY + boardH * 0.5 + 0.28, 0);
  const botTrim = new THREE.Mesh(trimGeo, trimMat);
  botTrim.position.set(0, centerY - boardH * 0.5 - 0.28, 0);
  group.add(topTrim, botTrim);

  const lampGeo = track(new THREE.BoxGeometry(0.62, 0.14, 0.26));
  for (const lx of [-2.8, 0, 2.8]) {
    const frontLamp = new THREE.Mesh(lampGeo, trimMat);
    frontLamp.position.set(lx, centerY + boardH * 0.5 + 0.55, 0.55);
    const backLamp = new THREE.Mesh(lampGeo, trimMat);
    backLamp.position.set(lx, centerY + boardH * 0.5 + 0.55, -0.55);
    group.add(frontLamp, backLamp);
  }

  const screenGeo = track(new THREE.PlaneGeometry(boardW, boardH));
  const addFace = (zOff: number, rotY: number) => {
    const plate = new THREE.Mesh(screenGeo, backMat);
    plate.position.set(0, centerY, zOff);
    plate.rotation.y = rotY;
    const screen = new THREE.Mesh(screenGeo, sharedScreen.mat);
    screen.position.set(0, centerY, zOff + (rotY === 0 ? 0.02 : -0.02));
    screen.rotation.y = rotY;
    screen.scale.set(sharedScreen.scaleX, sharedScreen.scaleY, 1);
    group.add(plate, screen);
  };
  addFace(depth * 0.5 + 0.04, 0);
  addFace(-(depth * 0.5 + 0.04), Math.PI);

  parent.add(group);

  return {
    group,
    dispose: () => {
      geos.forEach((g) => g.dispose());
      releaseSharedScreen(sharedScreen);
      releaseSteelMat();
      releaseTrimMat(adItem.frameColor || '#fbbf24');
      releaseBackMat(adItem.bgColor || '#0f172a');
    },
  };
}

interface RibbonSample {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
}

function buildStripGeo(
  samples: RibbonSample[],
  offsetLeft: number,
  offsetRight: number,
  yLeft: number,
  yRight: number,
): THREE.BufferGeometry {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    positions.push(s.x + s.rx * offsetLeft, s.y + yLeft, s.z + s.rz * offsetLeft);
    positions.push(s.x + s.rx * offsetRight, s.y + yRight, s.z + s.rz * offsetRight);
    if (i < samples.length - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds a silky-smooth continuous curved ribbon road across all paint tunnels.
 * Follows terrain elevation seamlessly with zero stair-stepping.
 */
export function buildColorTourRoad(
  plan: ColorEpisodePlan,
  groundSampler: (x: number, z: number) => number,
): THREE.Group {
  const roadGroup = new THREE.Group();
  const samples: RibbonSample[] = [];
  const pushSample = (x: number, z: number, rotY: number) => {
    const fwd = colorHeadingForward(rotY);
    const rx = -fwd.z;
    const rz = fwd.x;
    const yL = groundSampler(x - rx * 4.7, z - rz * 4.7);
    const yC = groundSampler(x, z);
    const yR = groundSampler(x + rx * 4.7, z + rz * 4.7);
    samples.push({ x, y: Math.max(yL, yC, yR) + 0.14, z, rx, rz });
  };

  for (let i = 0; i < plan.stations.length; i++) {
    const st = plan.stations[i];
    const fwd = colorHeadingForward(st.headingRad);
    const prev = i > 0 ? plan.stations[i - 1] : null;
    const prevFwd = prev ? colorHeadingForward(prev.headingRad) : fwd;
    const p0 = prev
      ? { x: prev.showcasePos.x + prevFwd.x * 6.5, z: prev.showcasePos.z + prevFwd.z * 6.5 }
      : plan.startPos;
    const h0 = prev ? prev.headingRad : plan.startHeadingRad;

    const transitSteps = i === 0 ? 12 : 24;
    for (let s = 0; s < transitSteps; s++) {
      const pt = sampleHermiteSegment(p0, h0, st.entryPos, st.headingRad, s / transitSteps);
      pushSample(pt.x, pt.z, pt.rotY);
    }
    const endDist = i + 1 < plan.stations.length ? 6.5 : 18;
    const endPt = { x: st.showcasePos.x + fwd.x * endDist, z: st.showcasePos.z + fwd.z * endDist };
    for (let s = 0; s <= 6; s++) {
      const u = s / 6;
      pushSample(
        st.entryPos.x + (endPt.x - st.entryPos.x) * u,
        st.entryPos.z + (endPt.z - st.entryPos.z) * u,
        st.headingRad,
      );
    }
  }

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide });
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide });

  const roadMesh = new THREE.Mesh(buildStripGeo(samples, -4.7, 4.7, 0.02, 0.02), asphaltMat);
  roadMesh.receiveShadow = true;
  roadGroup.add(roadMesh);

  roadGroup.add(new THREE.Mesh(buildStripGeo(samples, -5.05, -4.65, 0.16, 0.16), curbMat));
  roadGroup.add(new THREE.Mesh(buildStripGeo(samples, 4.65, 5.05, 0.16, 0.16), curbMat));
  roadGroup.add(new THREE.Mesh(buildStripGeo(samples, -5.05, -5.05, -2.6, 0.16), skirtMat));
  roadGroup.add(new THREE.Mesh(buildStripGeo(samples, 5.05, 5.05, 0.16, -2.6), skirtMat));

  // Sloped center dashed line following exact road pitch
  for (let i = 0; i < samples.length - 1; i += 2) {
    const a = samples[i];
    const b = samples[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 0.4) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.32, Math.min(2.4, segLen * 0.72)), dashMat);
    dash.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.06, (a.z + b.z) * 0.5);
    dash.rotation.order = 'YXZ';
    dash.rotation.y = Math.atan2(-dx, -dz);
    dash.rotation.x = -Math.PI / 2 + Math.atan2(dy, segLen);
    roadGroup.add(dash);
  }

  return roadGroup;
}
