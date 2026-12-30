import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { addProWheelPair, buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 8,
  id: 'light_jet',
  name: 'Jet Ringan',
  category: 'pesawat',
  interaction: 'aircraft',
  defaultColor: '#38bdf8',
  defaultScale: 1,
  halfExtents: { x: 4.2, y: 1.1, z: 4 },
  mass: 2400,
  maxSpeed: 56,
  soundClass: 'aircraft',
  tags: ['jet', 'cepat', 'terbang'],
  description: 'Pesawat jet tempur ringan bersayap delta, intake ganda, kanopi gelembung emas, dan afterburner kembar.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel }) {
    const accentMat = mat('#0f172a', 0.34, 0.55);
    const chromeMat = mat('#cbd5e1', 0.18, 0.88);
    const canopyGold = mat('#a16207', 0.08, 0.84, {
      transparent: true,
      opacity: 0.86,
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 0.08,
    });
    const burnerMat = mat('#38bdf8', 0.15, 0.2, {
      emissive: new THREE.Color('#38bdf8'),
      emissiveIntensity: 1.7,
    });

    // Sculpted supersonic fuselage spine (+shapeX -> -worldZ front)
    const fuseProfile: ReadonlyArray<readonly [number, number]> = [
      [-3.35, 0.96],
      [-3.18, 1.44],
      [-0.6, 1.56],
      [1.2, 1.52],
      [2.8, 1.24],
      [3.35, 1.08],
      [3.0, 0.82],
      [-3.3, 0.78],
    ];
    const fuse = shadow(new THREE.Mesh(buildProfileExtrude(fuseProfile, 1.32, 0.14, 0.06, 3), paintMat));
    bodyGroup.add(fuse);

    // Smooth painted fuselage nose transition fairing leading seamlessly into sleek black radar radome
    // Rotate geometry first so Y->+Z (rear) and -Y->-Z (front); then scale X wider, Y sleeker, Z untouched
    const fairingGeo = new THREE.CylinderGeometry(0.62, 0.42, 1.15, 18);
    fairingGeo.rotateX(Math.PI / 2);
    fairingGeo.scale(1.1, 0.66, 1);
    const noseFairing = shadow(new THREE.Mesh(fairingGeo, paintMat));
    noseFairing.position.set(0, 1.08, -3.65);
    bodyGroup.add(noseFairing);

    const coneGeo = new THREE.ConeGeometry(0.42, 1.55, 18);
    coneGeo.rotateX(-Math.PI / 2);
    coneGeo.scale(1.1, 0.66, 1);
    const nose = shadow(new THREE.Mesh(coneGeo, accentMat));
    nose.position.set(0, 1.08, -5.0);
    bodyGroup.add(nose);

    const pitotGeo = new THREE.CylinderGeometry(0.014, 0.025, 0.62, 6);
    pitotGeo.rotateX(Math.PI / 2);
    const pitot = new THREE.Mesh(pitotGeo, chromeMat);
    pitot.position.set(0, 1.08, -6.02);
    bodyGroup.add(pitot);

    // Sculpted teardrop fighter canopy + thin arch frame + dark ejection seat headrest
    const canopyGeo = new THREE.CapsuleGeometry(0.32, 1.68, 8, 14);
    canopyGeo.rotateX(Math.PI / 2);
    canopyGeo.scale(0.92, 0.78, 1);
    const canopy = shadow(new THREE.Mesh(canopyGeo, canopyGold));
    canopy.position.set(0, 1.56, -1.42);
    bodyGroup.add(canopy);
    const canopyArch = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.024, 6, 16, Math.PI), accentMat);
    canopyArch.position.set(0, 1.5, -1.55);
    canopyArch.scale.set(0.92, 0.82, 1);
    bodyGroup.add(canopyArch);
    const seatHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 0.18), accentMat);
    seatHead.position.set(0, 1.48, -1.2);
    bodyGroup.add(seatHead);

    // Swept delta wings (extruded triangle planform) + wingtip rails + nav lights
    for (const s of [-1, 1]) {
      const wingShape = new THREE.Shape();
      wingShape.moveTo(0, -1.35);
      wingShape.lineTo(s * 3.75, 1.15);
      wingShape.lineTo(s * 3.75, 1.78);
      wingShape.lineTo(0, 2.25);
      wingShape.closePath();
      const wGeo = new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.11,
        bevelEnabled: true,
        bevelThickness: 0.025,
        bevelSize: 0.025,
        bevelSegments: 2,
      });
      wGeo.rotateX(Math.PI / 2);
      const wing = shadow(new THREE.Mesh(wGeo, paintMat));
      wing.position.set(s * 0.56, 1.1, 0.15);
      bodyGroup.add(wing);

      // Wingtip missile rail + nav strobe
      const rail = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.65, 8), accentMat));
      rail.rotation.x = Math.PI / 2;
      rail.position.set(s * 4.3, 1.06, 1.5);
      bodyGroup.add(rail);
      const nav = new THREE.Mesh(
        new THREE.SphereGeometry(0.08, 8, 8),
        mat(s < 0 ? '#ef4444' : '#22c55e', 0.2, 0.1, {
          emissive: new THREE.Color(s < 0 ? '#ef4444' : '#22c55e'),
          emissiveIntensity: 1.5,
        }),
      );
      nav.position.set(s * 4.3, 1.06, 0.65);
      bodyGroup.add(nav);

      // Twin side supersonic engine air intakes with chamfered splitter cowls
      const intakeCowl = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.36, 2.3), paintMat));
      intakeCowl.position.set(s * 0.74, 1.04, -0.52);
      bodyGroup.add(intakeCowl);
      const splitter = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.36, 0.26), accentMat);
      splitter.position.set(s * 0.94, 1.04, -1.66);
      splitter.rotation.y = s * -0.18;
      bodyGroup.add(splitter);
      const lip = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.3), mat('#05070b', 0.92, 0.05));
      lip.position.set(s * 0.74, 1.04, -1.68);
      lip.rotation.y = Math.PI;
      bodyGroup.add(lip);

      // Twin canted supersonic vertical tailfins
      const finProfile: ReadonlyArray<readonly [number, number]> = [
        [-3.32, 1.32],
        [-3.18, 2.72],
        [-2.78, 2.72],
        [-1.85, 1.38],
      ];
      const fin = shadow(new THREE.Mesh(buildProfileExtrude(finProfile, 0.1, 0.025, 0.025, 2), accentMat));
      fin.position.set(s * 0.72, 0, 0);
      fin.rotation.z = s * -0.28;
      bodyGroup.add(fin);

      // Twin angled horizontal stabilators
      const stab = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.08, 0.92), paintMat));
      stab.position.set(s * 1.48, 1.08, 2.85);
      stab.rotation.y = s * -0.35;
      bodyGroup.add(stab);

      // Twin metallic exhaust nozzles + glowing blue afterburner cores
      const nozzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.56, 12), darkSteel));
      nozzle.rotation.x = Math.PI / 2;
      nozzle.position.set(s * 0.36, 1.06, 3.45);
      bodyGroup.add(nozzle);
      const flame = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.9, 10), burnerMat);
      flame.rotation.x = Math.PI / 2;
      flame.position.set(s * 0.36, 1.06, 4.02);
      bodyGroup.add(flame);
    }

    // Tricycle landing gear
    const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.65, 8), chromeMat);
    noseStrut.position.set(0, 0.52, -2.55);
    bodyGroup.add(noseStrut);
    const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 12), accentMat);
    noseWheel.rotation.z = Math.PI / 2;
    noseWheel.position.set(0, 0.18, -2.55);
    bodyGroup.add(noseWheel);
    rig.wheels.push(noseWheel);

    addProWheelPair(rig, root, {
      xOffset: 0.98,
      yCenter: 0.26,
      zPos: 0.55,
      radius: 0.26,
      width: 0.16,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#38bdf8',
      centerLockColor: '#0f172a',
    });
  },
};

export default objectPlugin;
