import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import {
  mat,
  shadow,
  addVehicleLights,
  addDecalPlate,
} from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 12,
  id: 'tank_mini',
  name: 'Tank Mini',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#4d7c0f',
  defaultScale: 1,
  halfExtents: { x: 1.42, y: 1.18, z: 2.38 },
  mass: 8400,
  maxSpeed: 24,
  soundClass: 'truck',
  tags: ['tank', 'tempur', 'meriam', 'militer', 'perang'],
  description: 'Tank tempur lapis baja kompak lengkap dengan rantai roda berat dan meriam laras panjang (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat }) {
    const treadMat = mat('#111827', 0.9, 0.14);
    const oliveDarkMat = mat('#365314', 0.58, 0.25);
    const steelMat = mat('#475569', 0.42, 0.65);
    const tipMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 1.1,
      roughness: 0.35,
      metalness: 0.2,
    });

    // Armored lower hull
    const hull = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.72, 4.18), paintMat));
    hull.position.set(0, 0.84, 0);
    bodyGroup.add(hull);

    // Sloped front armor glacis
    const glacis = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.52, 0.92), oliveDarkMat));
    glacis.position.set(0, 0.84, -2.18);
    glacis.rotation.x = 0.52;
    bodyGroup.add(glacis);

    // Rear engine vents
    const rearDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.24, 1.05), darkSteel));
    rearDeck.position.set(0, 1.24, 1.48);
    bodyGroup.add(rearDeck);

    // Heavy left & right armored track skirts + tread housings
    ([-1.18, 1.18] as const).forEach((tx) => {
      const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.46, 4.35), oliveDarkMat));
      skirt.position.set(tx, 0.78, 0);
      bodyGroup.add(skirt);

      const trackBand = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.62, 4.24), treadMat));
      trackBand.position.set(tx, 0.46, 0);
      bodyGroup.add(trackBand);

      // 4 road wheels per side protruding slightly so rotation is visible
      ([-1.58, -0.52, 0.52, 1.58] as const).forEach((wz) => {
        const wPivot = new THREE.Group();
        wPivot.position.set(tx, 0.42, wz);
        const wheel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.54, 12), treadMat));
        wheel.rotation.z = Math.PI / 2;
        wPivot.add(wheel);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.58, 8), steelMat);
        hub.rotation.z = Math.PI / 2;
        wPivot.add(hub);
        root.add(wPivot);
        rig.wheels.push(wPivot);
      });
    });

    // Armored Turret + Long Heavy Cannon
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.46, 0.08);

    const turretBody = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.72, 1.98), paintMat));
    turret.add(turretBody);

    const turretBevel = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.58, 0.55), oliveDarkMat));
    turretBevel.position.set(0, 0.02, -1.04);
    turretBevel.rotation.x = 0.25;
    turret.add(turretBevel);

    // Commander hatch
    const hatch = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.18, 10), chassisMat));
    hatch.position.set(0.28, 0.42, 0.25);
    turret.add(hatch);

    // Tactical radio antenna
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.45, 6), steelMat);
    ant.position.set(-0.56, 1.02, 0.62);
    turret.add(ant);

    // Mantlet + long barrel cannon pointing forward (-Z)
    const mantlet = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.44), darkSteel));
    mantlet.position.set(0, 0.02, -1.22);
    turret.add(mantlet);

    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.14, 2.75, 12), steelMat));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.02, -2.55);
    turret.add(barrel);

    const muzzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 10), darkSteel));
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.02, -3.82);
    turret.add(muzzle);

    const glowRing = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.08, 10), tipMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(0, 0.02, -4.0);
    turret.add(glowRing);

    bodyGroup.add(turret);

    addVehicleLights(rig, bodyGroup, 0.82, 0.92, -2.35, 0.82, 2.1);
    addDecalPlate(rig, bodyGroup, 1.35, 0.38, new THREE.Vector3(0.86, 1.46, 0.08), Math.PI / 2);
  },
};

export default objectPlugin;
