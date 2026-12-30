import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addProLightCluster,
  buildProfileExtrude,
} from '../../../engine/realisticCarParts.ts';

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
  description: 'Tank tempur modern lapis baja miring dengan blok ERA, peluncur asap, cupola komandan, dan meriam ber-fume extractor (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat }) {
    const treadMat = mat('#111827', 0.92, 0.14);
    const oliveDarkMat = mat('#365314', 0.56, 0.28);
    const steelMat = mat('#475569', 0.38, 0.72);
    const gunMetal = mat('#334155', 0.32, 0.8);
    const tipMat = new THREE.MeshStandardMaterial({
      color: '#f97316',
      emissive: '#ea580c',
      emissiveIntensity: 1.0,
      roughness: 0.3,
      metalness: 0.2,
    });

    // Sloped composite MBT armored hull profile (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.14, 0.56],
      [-2.08, 1.18],
      [-1.12, 1.24],
      [1.36, 1.2],
      [2.26, 0.84],
      [2.16, 0.56],
    ];
    const hull = shadow(new THREE.Mesh(buildProfileExtrude(hullProfile, 2.08, 0.08, 0.05, 2), paintMat));
    bodyGroup.add(hull);

    // Front glacis ERA reactive armor bricks
    for (const ex of [-0.62, -0.2, 0.2, 0.62]) {
      const era = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.08, 0.34), oliveDarkMat));
      era.position.set(ex, 1.08, -1.94);
      era.rotation.x = 0.38;
      bodyGroup.add(era);
    }

    // Rear engine deck louvered radiator grilles + exhaust vents
    const rearDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.14, 0.96), darkSteel));
    rearDeck.position.set(0, 1.28, 1.48);
    bodyGroup.add(rearDeck);
    for (let gz = 1.12; gz <= 1.84; gz += 0.18) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.04, 0.08), steelMat);
      louver.position.set(0, 1.36, gz);
      bodyGroup.add(louver);
    }

    // Heavy left & right armored side skirts + detailed track assemblies
    ([-1.18, 1.18] as const).forEach((tx) => {
      const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 4.38), oliveDarkMat));
      skirt.position.set(tx, 0.84, 0);
      bodyGroup.add(skirt);

      // Segmented skirt reactive armor panels
      for (const sz of [-1.45, -0.72, 0, 0.72, 1.45]) {
        const panel = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.3, 0.64), paintMat));
        panel.position.set(tx + (tx > 0 ? 0.02 : -0.02), 0.84, sz);
        bodyGroup.add(panel);
      }

      // Continuous upper/lower track belts
      const topTrack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.12, 3.92), treadMat);
      topTrack.position.set(tx, 0.68, 0);
      bodyGroup.add(topTrack);
      const botTrack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 3.32), treadMat);
      botTrack.position.set(tx, 0.1, 0);
      bodyGroup.add(botTrack);

      // 5 road wheels + raised front idler & rear drive sprocket
      ([-1.32, -0.66, 0, 0.66, 1.32] as const).forEach((wz) => {
        const wPivot = new THREE.Group();
        wPivot.position.set(tx, 0.36, wz);
        const rim = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.48, 14), treadMat));
        rim.rotation.z = Math.PI / 2;
        wPivot.add(rim);
        const dish = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.5, 10), oliveDarkMat);
        dish.rotation.z = Math.PI / 2;
        wPivot.add(dish);
        const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.54, 8), steelMat);
        hub.rotation.z = Math.PI / 2;
        wPivot.add(hub);
        root.add(wPivot);
        rig.wheels.push(wPivot);
      });

      // Front idler & rear drive sprocket
      for (const sz of [-1.86, 1.86]) {
        const spPivot = new THREE.Group();
        spPivot.position.set(tx, 0.48, sz);
        const sp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.48, 12), steelMat));
        sp.rotation.z = Math.PI / 2;
        spPivot.add(sp);
        root.add(spPivot);
        rig.wheels.push(spPivot);
      }
    });

    // Armored MBT composite wedge turret + long cannon
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.32, 0.04);

    const turretProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.12, 0],
      [-1.08, 0.62],
      [0.48, 0.64],
      [1.24, 0.38],
      [1.24, 0.14],
      [0.98, 0],
    ];
    const turretMesh = shadow(new THREE.Mesh(buildProfileExtrude(turretProfile, 1.72, 0.14, 0.06, 2), paintMat));
    turret.add(turretMesh);

    // Side turret storage bustle racks
    for (const s of [-1, 1]) {
      const bustle = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 1.32), oliveDarkMat));
      bustle.position.set(s * 0.92, 0.34, 0.36);
      turret.add(bustle);
      // 3-tube smoke grenade launcher cluster on turret cheeks
      for (let g = 0; g < 3; g++) {
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 8), darkSteel);
        tube.rotation.x = Math.PI / 2 - 0.35;
        tube.rotation.z = s * -0.25;
        tube.position.set(s * (0.64 + g * 0.11), 0.38, -0.82 + g * 0.06);
        turret.add(tube);
      }
    }

    // Commander cupola + periscopes + loader hatch
    const cupola = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 0.2, 12), chassisMat));
    cupola.position.set(0.32, 0.72, 0.22);
    turret.add(cupola);
    const lHatch = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.1, 12), oliveDarkMat));
    lHatch.position.set(-0.34, 0.68, 0.26);
    turret.add(lHatch);

    // Pintle roof machine gun
    const mgBody = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.44), darkSteel);
    mgBody.position.set(0.32, 0.9, 0.04);
    turret.add(mgBody);
    const mgBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.56, 6), gunMetal);
    mgBarrel.rotation.x = Math.PI / 2;
    mgBarrel.position.set(0.32, 0.9, -0.34);
    turret.add(mgBarrel);

    // Dual tactical whip antennas
    for (const ax of [-0.62, 0.62]) {
      const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.022, 1.55, 6), steelMat);
      ant.position.set(ax, 1.36, 0.76);
      ant.rotation.x = -0.06;
      turret.add(ant);
    }

    // Gun mantlet + long smoothbore barrel + fume extractor (bore evacuator) + glowing muzzle ring
    const mantlet = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.34, 0.48), darkSteel));
    mantlet.position.set(0, 0.26, -1.24);
    turret.add(mantlet);

    const barrel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.125, 2.85, 14), gunMetal));
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.26, -2.56);
    turret.add(barrel);

    const evac = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.58, 14), oliveDarkMat));
    evac.rotation.x = Math.PI / 2;
    evac.position.set(0, 0.26, -2.28);
    turret.add(evac);

    const muzzle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.26, 12), darkSteel));
    muzzle.rotation.x = Math.PI / 2;
    muzzle.position.set(0, 0.26, -3.9);
    turret.add(muzzle);

    const glowRing = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.07, 12), tipMat);
    glowRing.rotation.x = Math.PI / 2;
    glowRing.position.set(0, 0.26, -4.04);
    turret.add(glowRing);

    bodyGroup.add(turret);

    addProLightCluster(rig, bodyGroup, {
      frontX: 0.78,
      frontY: 0.96,
      frontZ: -2.29,
      frontW: 0.22,
      frontH: 0.12,
      rearX: 0.78,
      rearY: 0.96,
      rearZ: 2.21,
      rearW: 0.22,
      rearH: 0.1,
    });
    addDecalPlate(rig, bodyGroup, 1.15, 0.34, new THREE.Vector3(1.0, 1.66, 0.32), Math.PI / 2);
  },
};

export default objectPlugin;
