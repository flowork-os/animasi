import * as THREE from 'three';
import type { ModelRig } from '../../objects/types.ts';
import { mat, shadow } from '../../objects/shared.ts';

export interface ProWheelOptions {
  xOffset: number;
  yCenter: number;
  zPos: number;
  radius: number;
  width: number;
  steerable: boolean;
  spokeCount?: number;
  spokeStyle?: 'y_spoke' | 'twin_spoke' | 'beadlock';
  rimColor?: string;
  caliperColor?: string;
  knobby?: boolean;
  centerLockColor?: string;
}

const wheelMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getCachedWheelMat(
  key: string,
  color: string,
  roughness: number,
  metalness: number,
): THREE.MeshStandardMaterial {
  const cached = wheelMatCache.get(key);
  if (cached) return cached;
  const m = mat(color, roughness, metalness);
  wheelMatCache.set(key, m);
  return m;
}

/**
 * High-detail wheel assembly with sculpted tire shoulder, alloy spokes, vented brake rotor,
 * and a stationary painted brake caliper mounted inside the steer pivot (never spins with wheel).
 */
export function addProWheelPair(
  rig: ModelRig,
  parent: THREE.Object3D,
  opts: ProWheelOptions,
): void {
  const {
    xOffset,
    yCenter,
    zPos,
    radius,
    width,
    steerable,
    spokeCount = 10,
    spokeStyle = 'y_spoke',
    rimColor = '#1e242c',
    caliperColor = '#ef4444',
    knobby = false,
    centerLockColor = '#dc2626',
  } = opts;

  const tireMat = getCachedWheelMat('tire', '#171a1f', 0.9, 0.04);
  const treadMat = getCachedWheelMat('tread', '#111418', 0.96, 0.02);
  const barrelMat = getCachedWheelMat('barrel', '#0e1217', 0.55, 0.5);
  const rimMat = getCachedWheelMat(`rim:${rimColor}`, rimColor, 0.24, 0.86);
  const rotorMat = getCachedWheelMat('rotor', '#64748b', 0.34, 0.88);
  const caliperMat = getCachedWheelMat(`cal:${caliperColor}`, caliperColor, 0.26, 0.22);
  const lockMat = getCachedWheelMat(`lock:${centerLockColor}`, centerLockColor, 0.26, 0.8);
  const boltMat = getCachedWheelMat('bolt', '#cbd5e1', 0.25, 0.9);

  const rimR = radius * (knobby ? 0.52 : 0.68);
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width * 0.94, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const shoulderGeo = new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 6, 16);
  shoulderGeo.rotateY(Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, width * 0.84, 14);
  barrelGeo.rotateZ(Math.PI / 2);
  const outerLipGeo = new THREE.TorusGeometry(rimR, radius * (knobby ? 0.065 : 0.045), 6, 16);
  outerLipGeo.rotateY(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, 0.04, 12);
  rotorGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.24, 0.07, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(rimR * 0.11, rimR * 0.12, 0.09, 6);
  nutGeo.rotateZ(Math.PI / 2);
  const caliperGeo = new THREE.BoxGeometry(width * 0.28, radius * 0.42, radius * 0.24);
  const lugGeo = knobby ? new THREE.BoxGeometry(width * 0.38, 0.045, radius * 0.22) : null;
  const boltGeo = spokeStyle === 'beadlock' ? new THREE.CylinderGeometry(0.018, 0.018, 0.03, 5) : null;
  if (boltGeo) boltGeo.rotateZ(Math.PI / 2);
  const spokeW = spokeStyle === 'y_spoke' ? rimR * 0.09 : spokeStyle === 'twin_spoke' ? rimR * 0.11 : rimR * 0.2;
  const spokeGeo = new THREE.BoxGeometry(0.045, rimR * 0.94, spokeW);

  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * xOffset, yCenter, zPos);

    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(side * (width * 0.08), radius * 0.08, zPos < 0 ? radius * 0.34 : -radius * 0.34);
    pivot.add(caliper);

    const spinGroup = new THREE.Group();
    spinGroup.add(shadow(new THREE.Mesh(tireGeo, tireMat), true, true));

    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(shoulderGeo, tireMat);
      sh.position.x = sx * (width * 0.36);
      sh.scale.set(0.72, 1, 1);
      spinGroup.add(sh);
    }

    if (knobby && lugGeo) {
      const lugCount = 12;
      for (let i = 0; i < lugCount; i++) {
        const a = (i / lugCount) * Math.PI * 2;
        const rowShift = i % 2 === 0 ? -width * 0.24 : width * 0.24;
        const lug = new THREE.Mesh(lugGeo, treadMat);
        lug.position.set(rowShift, Math.cos(a) * (radius - 0.01), Math.sin(a) * (radius - 0.01));
        lug.rotation.x = -a;
        spinGroup.add(lug);
      }
    }

    spinGroup.add(new THREE.Mesh(barrelGeo, barrelMat));

    const outerLip = new THREE.Mesh(outerLipGeo, rimMat);
    outerLip.position.x = side * (width * 0.44);
    spinGroup.add(outerLip);

    if (spokeStyle === 'beadlock' && boltGeo) {
      for (let b = 0; b < 8; b++) {
        const a = (b / 8) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(side * (width * 0.47), Math.cos(a) * (rimR * 0.99), Math.sin(a) * (rimR * 0.99));
        spinGroup.add(bolt);
      }
    }

    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = side * (width * 0.16);
    spinGroup.add(rotor);

    const hubX = side * (width * 0.41);
    if (spokeStyle === 'y_spoke') {
      const pairs = Math.max(4, Math.min(5, Math.floor(spokeCount / 2)));
      for (let i = 0; i < pairs; i++) {
        const baseA = (i / pairs) * Math.PI * 2;
        for (const sgn of [-1, 1]) {
          const sp = new THREE.Mesh(spokeGeo, rimMat);
          const a = baseA + sgn * 0.16;
          sp.position.set(hubX, Math.cos(a) * (rimR * 0.48), Math.sin(a) * (rimR * 0.48));
          sp.rotation.x = -(a + sgn * 0.11);
          spinGroup.add(sp);
        }
      }
    } else {
      const cnt = Math.min(8, spokeCount);
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2;
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.position.set(hubX, Math.cos(a) * (rimR * 0.47), Math.sin(a) * (rimR * 0.47));
        sp.rotation.x = -a;
        spinGroup.add(sp);
      }
    }

    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.x = hubX;
    spinGroup.add(hub);

    const centerNut = new THREE.Mesh(nutGeo, lockMat);
    centerNut.position.x = side * (width * 0.43);
    spinGroup.add(centerNut);

    pivot.add(spinGroup);
    parent.add(pivot);
    rig.wheels.push(spinGroup);
    if (steerable) rig.frontSteerPivots.push(pivot);
  }
}
