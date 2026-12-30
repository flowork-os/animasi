import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addGrilleBars,
  addProEmergencyLightbar,
  addProLightCluster,
  addProWheelPair,
  addWingMirror,
  addWipers,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 8,
  id: 'ambulance',
  name: 'Ambulans',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 1.12, y: 1.32, z: 2.85 },
  mass: 3200,
  maxSpeed: 30,
  soundClass: 'sedan',
  tags: ['ambulans', 'medis', 'rescue', 'sirine'],
  description: 'Ambulans Type-III penyelamat dengan modul medis berbulat, lambang palang merah, strobo keliling, dan pintu ganda belakang.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, trimMat }) {
    const redMat = mat('#dc2626', 0.28, 0.08);
    const blueStripeMat = mat('#0284c7', 0.32, 0.1);
    const hiVisMat = mat('#facc15', 0.35, 0.08);
    const rubberMat = mat('#111419', 0.88, 0.06);
    const chromeMat = mat('#cbd5e1', 0.18, 0.9);
    const darkGlass = mat('#0d1624', 0.07, 0.38, { transparent: true, opacity: 0.9 });
    const meshMat = new THREE.MeshStandardMaterial({
      map: getHoneycombTexture(),
      roughness: 0.55,
      metalness: 0.45,
    });

    // Sculpted Type-III van front cab (+shapeX -> -worldZ front)
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [0.8, 0.56],
      [2.82, 0.56],
      [2.88, 1.08],
      [2.64, 1.32],
      [2.16, 1.38],
      [1.7, 1.98],
      [0.8, 2.04],
    ];
    const cab = shadow(new THREE.Mesh(buildProfileExtrude(cabProfile, 2.08, 0.09, 0.06, 3), paintMat));
    bodyGroup.add(cab);

    // Tall beveled rear patient rescue module
    const boxProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.68, 0.56],
      [-2.68, 2.48],
      [-2.52, 2.6],
      [0.74, 2.6],
      [0.88, 2.44],
      [0.88, 0.56],
    ];
    const box = shadow(new THREE.Mesh(buildProfileExtrude(boxProfile, 2.24, 0.09, 0.06, 3), paintMat));
    bodyGroup.add(box);

    // High-visibility emergency red & blue reflective livery stripes
    const redBand = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.2, 3.56), redMat);
    redBand.position.set(0, 1.0, 0.92);
    bodyGroup.add(redBand);
    const blueBand = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.1, 3.56), blueStripeMat);
    blueBand.position.set(0, 1.18, 0.92);
    bodyGroup.add(blueBand);
    const hiVisBand = new THREE.Mesh(new THREE.BoxGeometry(2.28, 0.07, 3.56), hiVisMat);
    hiVisBand.position.set(0, 0.85, 0.92);
    bodyGroup.add(hiVisBand);

    // Cab side red stripe Continuation
    const cabStripe = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.16, 1.72), redMat);
    cabStripe.position.set(0, 1.0, -1.78);
    bodyGroup.add(cabStripe);

    // Windshield & wipers + cab door windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.62, 0.06), darkGlass);
    wind.position.set(0, 1.66, -2.06);
    wind.rotation.x = 0.62;
    bodyGroup.add(wind);
    addWipers(bodyGroup, 1.44, -2.26, 1.56, 0.62, rubberMat);

    for (const s of [-1, 1]) {
      const sw = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.54, 1.06), darkGlass);
      sw.position.set(s * 1.045, 1.64, -1.55);
      bodyGroup.add(sw);
      // Red cross medical emblem on module sides
      const cv = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.66, 0.2), redMat);
      cv.position.set(s * 1.14, 1.82, 0.96);
      bodyGroup.add(cv);
      const ch = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.2, 0.66), redMat);
      ch.position.set(s * 1.14, 1.82, 0.96);
      bodyGroup.add(ch);
      // Side storage compartment seams & chrome latches
      const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.72, 0.78), darkSteel);
      doorFrame.position.set(s * 1.135, 1.06, 2.02);
      bodyGroup.add(doorFrame);
      const latch = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.07, 0.12), chromeMat);
      latch.position.set(s * 1.15, 1.08, 1.76);
      bodyGroup.add(latch);
      // Flared fender arches & running step
      addFlareArch(bodyGroup, s * 1.02, 0.45, -1.85, 0.47, 0.08, 0.2, rubberMat);
      addFlareArch(bodyGroup, s * 1.08, 0.45, 1.68, 0.47, 0.08, 0.22, rubberMat);
      const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 1.15), trimMat));
      step.position.set(s * 1.05, 0.48, -1.52);
      bodyGroup.add(step);
    }

    // Rear double rescue doors with windows & diamond-plate step bumper
    const rearSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.9, 0.04), darkSteel);
    rearSeam.position.set(0, 1.56, 2.75);
    bodyGroup.add(rearSeam);
    for (const rx of [-0.52, 0.52]) {
      const rWin = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.54, 0.06), darkGlass);
      rWin.position.set(rx, 1.88, 2.75);
      bodyGroup.add(rWin);
    }
    const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.22, 0.28), trimMat));
    rBumper.position.set(0, 0.56, 2.8);
    bodyGroup.add(rBumper);

    // Front grille & chrome bumper
    addGrilleBars(bodyGroup, 1.24, 0.34, 0.94, -2.93, 3, rubberMat, chromeMat, meshMat);
    const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.26, 0.26), darkSteel));
    fBumper.position.set(0, 0.58, -2.92);
    bodyGroup.add(fBumper);

    // Main LED emergency lightbar on cab + upper module corner strobes wired to sirens
    addProEmergencyLightbar(rig, bodyGroup, 2.66, -0.58, 1.84);
    for (const s of [-1, 1]) {
      const strobeMat = mat(s < 0 ? '#dc2626' : '#2563eb', 0.16, 0.1, {
        emissive: new THREE.Color(s < 0 ? '#ef4444' : '#3b82f6'),
        emissiveIntensity: s < 0 ? 1.4 : 0.45,
      });
      const rStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), strobeMat);
      rStrobe.position.set(s * 0.82, 2.48, 2.74);
      bodyGroup.add(rStrobe);
      if (!rig.sirenRedMeshes) rig.sirenRedMeshes = [];
      if (!rig.sirenBlueMeshes) rig.sirenBlueMeshes = [];
      if (s < 0) rig.sirenRedMeshes.push(rStrobe);
      else rig.sirenBlueMeshes.push(rStrobe);
    }

    // Roof HVAC unit on patient module
    const hvac = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 1.35), trimMat));
    hvac.position.set(0, 2.72, 1.25);
    bodyGroup.add(hvac);

    addWingMirror(bodyGroup, 1.06, 1.54, -1.96, rubberMat, darkSteel, 1.2);
    addExhaustTip(bodyGroup, 0.72, 0.44, 2.72, 0.055, 0.22, chromeMat);

    addProWheelPair(rig, root, {
      xOffset: 1.02,
      yCenter: 0.44,
      zPos: -1.85,
      radius: 0.44,
      width: 0.3,
      steerable: true,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#cbd5e1',
      caliperColor: '#ef4444',
      centerLockColor: '#1e293b',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.04,
      yCenter: 0.44,
      zPos: 1.68,
      radius: 0.44,
      width: 0.34,
      steerable: false,
      spokeCount: 8,
      spokeStyle: 'twin_spoke',
      rimColor: '#cbd5e1',
      caliperColor: '#ef4444',
      centerLockColor: '#1e293b',
    });

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.82,
      frontY: 0.94,
      frontZ: -2.94,
      frontW: 0.32,
      frontH: 0.14,
      rearX: 0.88,
      rearY: 0.96,
      rearZ: 2.75,
      rearW: 0.28,
      rearH: 0.24,
    });
    addBadgePlate(bodyGroup, 'RESCUE 9', 0.5, 0.13, new THREE.Vector3(0, 0.58, -3.07), Math.PI, '#f8fafc', '#dc2626', '#0284c7');
    addBadgePlate(bodyGroup, 'RESCUE 9', 0.5, 0.13, new THREE.Vector3(0, 0.56, 2.95), 0, '#f8fafc', '#dc2626', '#0284c7');
    addDecalPlate(rig, bodyGroup, 1.8, 0.48, new THREE.Vector3(1.16, 2.34, 0.95), Math.PI / 2);
  },
};

export default objectPlugin;
