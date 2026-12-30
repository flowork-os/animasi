import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { addProWheelPair, buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 7,
  id: 'prop_plane',
  name: 'Pesawat Propeller',
  category: 'pesawat',
  interaction: 'aircraft',
  defaultColor: '#f8fafc',
  defaultScale: 1,
  halfExtents: { x: 4.5, y: 1.35, z: 3.4 },
  mass: 1200,
  maxSpeed: 44,
  soundClass: 'aircraft',
  tags: ['pesawat', 'baling-baling', 'terbang'],
  description: 'Pesawat latih sayap tinggi Cessna-style dengan fuselage tirus, baling-baling 3 bilah, kokpit kaca, dan lampu navigasi.',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, trimMat }) {
    const redMat = mat('#dc2626', 0.3, 0.18);
    const darkGlass = mat('#0a1524', 0.06, 0.4, { transparent: true, opacity: 0.88 });
    const chromeMat = mat('#cbd5e1', 0.18, 0.9);

    // Sculpted tapered Cessna fuselage (+shapeX -> -worldZ front)
    const fuseProfile: ReadonlyArray<readonly [number, number]> = [
      [-3.15, 1.36],
      [-2.95, 1.56],
      [-0.8, 1.72],
      [0.4, 2.0],
      [1.45, 2.0],
      [2.15, 1.58],
      [3.05, 1.44],
      [3.05, 0.98],
      [2.25, 0.82],
      [-0.5, 0.86],
      [-3.15, 1.2],
    ];
    const fuselage = shadow(new THREE.Mesh(buildProfileExtrude(fuseProfile, 1.18, 0.1, 0.06, 3), paintMat));
    bodyGroup.add(fuselage);

    // Sporty crimson livery stripe along both fuselage sides
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.16, 5.5), redMat);
    stripe.position.set(0, 1.26, 0.18);
    bodyGroup.add(stripe);

    // Rounded aerodynamic cowling nose & cooling intakes
    const cowl = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 0.65, 16), redMat));
    cowl.rotation.x = Math.PI / 2;
    cowl.position.set(0, 1.26, -3.28);
    bodyGroup.add(cowl);
    for (const sx of [-0.24, 0.24]) {
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.08), darkSteel);
      intake.position.set(sx, 1.16, -3.6);
      bodyGroup.add(intake);
    }

    // Panoramic tinted cockpit windshield + side windows
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.52, 0.08), darkGlass);
    wind.position.set(0, 1.76, -1.78);
    wind.rotation.x = 0.72;
    bodyGroup.add(wind);
    for (const s of [-1, 1]) {
      const sideW = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 1.78), darkGlass);
      sideW.position.set(s * 0.6, 1.66, -0.58);
      bodyGroup.add(sideW);
    }

    // High-mounted dihedral main wings with airfoil taper & wingtip nav strobes
    for (const s of [-1, 1]) {
      const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(4.45, 0.15, 1.38), paintMat));
      wing.position.set(s * 2.26, 2.04, -0.58);
      wing.rotation.z = s * 0.04;
      bodyGroup.add(wing);
      const wingTip = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.16, 1.12), redMat));
      wingTip.position.set(s * 4.52, 2.14, -0.52);
      bodyGroup.add(wingTip);
      // Angled wing lift struts
      const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.35, 8), darkSteel);
      strut.position.set(s * 1.4, 1.46, -0.68);
      strut.rotation.z = s * -0.96;
      bodyGroup.add(strut);
      // Nav lights: port red, starboard green
      const nav = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 8, 8),
        mat(s < 0 ? '#ef4444' : '#22c55e', 0.2, 0.1, {
          emissive: new THREE.Color(s < 0 ? '#ef4444' : '#22c55e'),
          emissiveIntensity: 1.5,
        }),
      );
      nav.position.set(s * 4.72, 2.14, -0.82);
      bodyGroup.add(nav);
    }

    // Horizontal tailplane + swept vertical stabilizer fin with top beacon
    const tailWing = shadow(new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.11, 0.82), paintMat));
    tailWing.position.set(0, 1.52, 2.75);
    bodyGroup.add(tailWing);

    const finProfile: ReadonlyArray<readonly [number, number]> = [
      [-3.18, 1.38],
      [-3.0, 2.76],
      [-2.58, 2.76],
      [-1.78, 1.46],
    ];
    const fin = shadow(new THREE.Mesh(buildProfileExtrude(finProfile, 0.12, 0.03, 0.03, 2), redMat));
    bodyGroup.add(fin);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.4 }),
    );
    beacon.position.set(0, 2.82, 2.95);
    bodyGroup.add(beacon);

    // Tricycle landing gear struts + wheel pants fairings + pro wheels
    for (const s of [-0.92, 0.92]) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.72, 0.14), chromeMat);
      leg.position.set(s * 0.74, 0.62, -0.58);
      leg.rotation.z = s * 0.36;
      bodyGroup.add(leg);
      const pant = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.64), paintMat));
      pant.position.set(s, 0.34, -0.58);
      bodyGroup.add(pant);
    }
    const noseStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.76, 8), chromeMat);
    noseStrut.position.set(0, 0.56, -2.25);
    bodyGroup.add(noseStrut);
    const noseWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 12), darkSteel);
    noseWheel.rotation.z = Math.PI / 2;
    noseWheel.position.set(0, 0.2, -2.25);
    bodyGroup.add(noseWheel);
    rig.wheels.push(noseWheel);

    addProWheelPair(rig, root, {
      xOffset: 0.98,
      yCenter: 0.28,
      zPos: -0.58,
      radius: 0.28,
      width: 0.16,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'twin_spoke',
      rimColor: '#94a3b8',
      caliperColor: '#ef4444',
      centerLockColor: '#1e293b',
    });

    // Landing LED light on nose cowling
    const landing = new THREE.Mesh(
      new THREE.CircleGeometry(0.11, 10),
      mat('#fffbeb', 0.1, 0.1, { emissive: new THREE.Color('#fef08a'), emissiveIntensity: 1.0 }),
    );
    landing.position.set(0, 1.05, -3.62);
    landing.rotation.y = Math.PI;
    bodyGroup.add(landing);
    rig.headlightMeshes.push(landing);

    // Spinner cone + 3-blade aerodynamic propeller (rig.propellers[0])
    const prop = new THREE.Group();
    prop.position.set(0, 1.26, -3.66);
    const spinner = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.42, 14), trimMat);
    spinner.rotation.x = -Math.PI / 2;
    spinner.position.z = -0.14;
    prop.add(spinner);
    for (let b = 0; b < 3; b++) {
      const a = (b / 3) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.18, 0.04), darkSteel);
      blade.position.set(Math.sin(a) * 0.56, Math.cos(a) * 0.56, 0);
      blade.rotation.z = -a;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.165, 0.18, 0.045), mat('#facc15', 0.35, 0.1));
      tip.position.set(Math.sin(a) * 1.06, Math.cos(a) * 1.06, 0);
      tip.rotation.z = -a;
      prop.add(blade, tip);
    }
    bodyGroup.add(prop);
    rig.propellers.push(prop);
  },
};

export default objectPlugin;
