import * as THREE from 'three';
import { colorHeadingForward, sampleHermiteSegment } from '../../sim/colorMode/index.ts';
import type { GarageMatchRound } from '../../sim/garageMatch/index.ts';

interface RibbonSample {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
}

export interface GarageRoadBuild {
  group: THREE.Group;
  dispose: () => void;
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
 * Builds a clean continuous curved asphalt road linking the round start to all 3
 * freestanding garages (Reklame banners stay exclusively on top of each garage roof).
 */
export function buildGarageAdventureRoad(
  round: GarageMatchRound,
  groundSampler: (x: number, z: number) => number,
): GarageRoadBuild {
  const group = new THREE.Group();
  group.name = `garage_adventure_road_r${round.roundIndex}`;

  const b0 = round.bays[0];
  const b1 = round.bays[1];
  const b2 = round.bays[2];

  const segments = [
    { from: { x: round.startX, z: round.startZ }, hFrom: round.startHeadingRad, to: { x: b0.inspectX, z: b0.inspectZ }, hTo: b0.approachHeadingRad, steps: 18 },
    { from: { x: b0.inspectX, z: b0.inspectZ }, hFrom: b0.approachHeadingRad + Math.PI, to: { x: b1.inspectX, z: b1.inspectZ }, hTo: b1.approachHeadingRad, steps: 22 },
    { from: { x: b1.inspectX, z: b1.inspectZ }, hFrom: b1.approachHeadingRad + Math.PI, to: { x: b2.inspectX, z: b2.inspectZ }, hTo: b2.approachHeadingRad, steps: 22 },
    { from: { x: b2.inspectX, z: b2.inspectZ }, hFrom: b2.approachHeadingRad + Math.PI, to: { x: b0.inspectX, z: b0.inspectZ }, hTo: b0.approachHeadingRad, steps: 22 },
  ];

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide });

  for (const seg of segments) {
    const samples: RibbonSample[] = [];
    for (let i = 0; i <= seg.steps; i++) {
      const pt = sampleHermiteSegment(seg.from, seg.hFrom, seg.to, seg.hTo, i / seg.steps);
      const fwd = colorHeadingForward(pt.rotY);
      const rx = -fwd.z;
      const rz = fwd.x;
      const yL = groundSampler(pt.x - rx * 3.8, pt.z - rz * 3.8);
      const yC = groundSampler(pt.x, pt.z);
      const yR = groundSampler(pt.x + rx * 3.8, pt.z + rz * 3.8);
      samples.push({ x: pt.x, y: Math.max(yL, yC, yR) + 0.12, z: pt.z, rx, rz });
    }
    const roadMesh = new THREE.Mesh(buildStripGeo(samples, -3.7, 3.7, 0.02, 0.02), asphaltMat);
    roadMesh.receiveShadow = true;
    group.add(roadMesh);
    group.add(new THREE.Mesh(buildStripGeo(samples, -4.02, -3.65, 0.14, 0.14), curbMat));
    group.add(new THREE.Mesh(buildStripGeo(samples, 3.65, 4.02, 0.14, 0.14), curbMat));
    group.add(new THREE.Mesh(buildStripGeo(samples, -4.02, -4.02, -2.4, 0.14), skirtMat));
    group.add(new THREE.Mesh(buildStripGeo(samples, 4.02, 4.02, 0.14, -2.4), skirtMat));

    for (let i = 0; i < samples.length - 1; i += 2) {
      const a = samples[i];
      const b = samples[i + 1];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const len = Math.hypot(dx, dz);
      if (len < 0.35) continue;
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, Math.min(2.0, len * 0.68)), dashMat);
      dash.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.06, (a.z + b.z) * 0.5);
      dash.rotation.order = 'YXZ';
      dash.rotation.y = Math.atan2(-dx, -dz);
      dash.rotation.x = -Math.PI / 2 + Math.atan2(dy, len);
      group.add(dash);
    }
  }

  return {
    group,
    dispose: () => {},
  };
}
