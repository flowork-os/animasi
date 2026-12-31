import * as THREE from 'three';
import type { AdBillboardItem } from '../../sim/adBillboards.ts';
import type { ConvoyOrderEpisodePlan } from '../../sim/convoyOrder/index.ts';
import {
  attachTunnelAdBillboard,
  resolveTunnelAdItem,
  type AttachedAdBillboard,
} from '../colorTunnel/roadAndAdBuilder.ts';

interface RibbonSample {
  x: number;
  y: number;
  z: number;
  rx: number;
  rz: number;
}

export interface ConvoyRoadBuild {
  group: THREE.Group;
  adRig: AttachedAdBillboard;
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

function buildFinishArch(
  plan: ConvoyOrderEpisodePlan,
  groundY: number,
  adItems?: readonly AdBillboardItem[],
): { group: THREE.Group; adRig: AttachedAdBillboard } {
  const g = new THREE.Group();
  g.name = 'convoy_finish_gate';
  g.position.set(plan.finishGate.x, groundY, plan.finishGate.z);
  g.rotation.y = plan.finishGate.rotY;

  const pillarMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.35, metalness: 0.15 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.1 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#f59e0b', emissiveIntensity: 0.45, roughness: 0.25 });

  const pillarGeo = new THREE.BoxGeometry(1.1, 7.6, 1.1);
  const pL = new THREE.Mesh(pillarGeo, pillarMat);
  pL.position.set(-4.6, 3.8, 0);
  const pR = new THREE.Mesh(pillarGeo, pillarMat);
  pR.position.set(4.6, 3.8, 0);
  const cross = new THREE.Mesh(new THREE.BoxGeometry(10.6, 1.3, 1.25), trimMat);
  cross.position.set(0, 7.7, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(10.2, 0.34, 1.34), goldMat);
  stripe.position.set(0, 7.7, 0);
  g.add(pL, pR, cross, stripe);

  // Compact Reklame banner neatly atop the finish arch so it never blocks driving focus
  const adParent = new THREE.Group();
  adParent.position.set(0, 8.4, 0);
  adParent.scale.setScalar(0.65);
  g.add(adParent);
  const adItem = resolveTunnelAdItem(adItems, plan.finishGate.adSlotIndex);
  const adRig = attachTunnelAdBillboard(adParent, adItem, 0);

  return { group: g, adRig };
}

/**
 * Builds the continuous curved road ribbon following terrain elevations plus
 * the celebratory finish arch carrying a single compact Reklame banner.
 */
export function buildConvoyRoadAndGate(
  plan: ConvoyOrderEpisodePlan,
  groundSampler: (x: number, z: number) => number,
  adItems?: readonly AdBillboardItem[],
): ConvoyRoadBuild {
  const group = new THREE.Group();
  group.name = 'convoy_order_road';

  const makeSample = (x: number, z: number, rotY: number): RibbonSample => {
    // Vehicle forward is (-sin(rotY), -cos(rotY)) => right is (cos(rotY), -sin(rotY))
    const rx = Math.cos(rotY);
    const rz = -Math.sin(rotY);
    const yL = groundSampler(x - rx * 3.8, z - rz * 3.8);
    const yC = groundSampler(x, z);
    const yR = groundSampler(x + rx * 3.8, z + rz * 3.8);
    return { x, y: Math.max(yL, yC, yR) + 0.14, z, rx, rz };
  };

  const samples: RibbonSample[] = [];
  const firstPt = plan.path[0];
  const fFx = -Math.sin(firstPt.rotY);
  const fFz = -Math.cos(firstPt.rotY);
  for (const back of [18, 12, 6]) {
    samples.push(makeSample(firstPt.x - fFx * back, firstPt.z - fFz * back, firstPt.rotY));
  }

  const stride = Math.max(1, Math.floor(plan.path.length / 95));
  for (let i = 0; i < plan.path.length; i += stride) {
    const pt = plan.path[i];
    samples.push(makeSample(pt.x, pt.z, pt.rotY));
  }
  const lastPt = plan.path[plan.path.length - 1];
  samples.push(makeSample(lastPt.x, lastPt.z, lastPt.rotY));
  const lFx = -Math.sin(lastPt.rotY);
  const lFz = -Math.cos(lastPt.rotY);
  for (const ahead of [8, 16]) {
    samples.push(makeSample(lastPt.x + lFx * ahead, lastPt.z + lFz * ahead, lastPt.rotY));
  }

  const asphaltMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9, metalness: 0.04, side: THREE.DoubleSide });
  const curbMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.6, metalness: 0.1, side: THREE.DoubleSide });
  const skirtMat = new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
  const dashMat = new THREE.MeshBasicMaterial({ color: '#fde047', side: THREE.DoubleSide });

  const roadMesh = new THREE.Mesh(buildStripGeo(samples, -3.5, 3.5, 0.02, 0.02), asphaltMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);
  group.add(new THREE.Mesh(buildStripGeo(samples, -3.85, -3.45, 0.14, 0.14), curbMat));
  group.add(new THREE.Mesh(buildStripGeo(samples, 3.45, 3.85, 0.14, 0.14), curbMat));
  group.add(new THREE.Mesh(buildStripGeo(samples, -3.85, -3.85, -2.5, 0.14), skirtMat));
  group.add(new THREE.Mesh(buildStripGeo(samples, 3.85, 3.85, 0.14, -2.5), skirtMat));

  for (let i = 0; i < samples.length - 1; i += 2) {
    const a = samples[i];
    const b = samples[i + 1];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const len = Math.hypot(dx, dz);
    if (len < 0.35) continue;
    const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.28, Math.min(2.1, len * 0.65)), dashMat);
    dash.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 + 0.06, (a.z + b.z) * 0.5);
    dash.rotation.order = 'YXZ';
    dash.rotation.y = Math.atan2(-dx, -dz);
    dash.rotation.x = -Math.PI / 2 + Math.atan2(dy, len);
    group.add(dash);
  }

  const gateGy = groundSampler(plan.finishGate.x, plan.finishGate.z);
  const gate = buildFinishArch(plan, gateGy, adItems);
  group.add(gate.group);

  return {
    group,
    adRig: gate.adRig,
    dispose: () => {
      gate.adRig.group.parent?.remove(gate.adRig.group);
      gate.adRig.dispose();
    },
  };
}
