import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  applyTankArmorFinish,
  createTankPalette,
  addTankTrackAssembly,
  addSmokeLauncherBank,
  addTankCannon,
  addRoofMachineGun,
  addCommanderSight,
  addTankDetails,
  addTankLights,
  buildArmoredWedge,
} from '../../../engine/realisticTankParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 16,
  id: 'tank_merkava',
  name: 'Merkava Mk.4M',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#8a826f',
  defaultScale: 1,
  halfExtents: { x: 1.74, y: 1.42, z: 2.78 },
  mass: 17000,
  maxSpeed: 21,
  soundClass: 'truck',
  tags: ['tank', 'merkava', 'mk4', 'trophy', 'militer', 'tempur', 'meriam'],
  description:
    'Tank tempur utama Merkava Mk.4M dengan mesin depan berlouver, turret wedge tipis seperti piringan terbang, sistem APS Trophy, tirai rantai bola belakang, 2 senapan mesin atap, dan meriam 120mm MG253.',
  build3D({ rig, root, bodyGroup, paintMat }) {
    applyTankArmorFinish(paintMat);
    const pal = createTankPalette('#635d4f', '#38bdf8');

    // Signature Merkava FRONT-ENGINE high-nose hull (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.56, 0.56],
      [-2.62, 1.24], // tall rear troop/ammo compartment (+Z)
      [0.42, 1.26],
      [1.76, 1.2], // long flat front engine hood (-Z)
      [2.56, 0.9],
      [2.44, 0.52],
    ];
    bodyGroup.add(buildArmoredWedge(hullProfile, 2.38, 0.06, 0.04, paintMat));

    // Iconic front engine hood louvered radiator deck + right-side exhaust grille
    const hoodDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 1.18), pal.armorDark));
    hoodDeck.position.set(0.18, 1.24, -1.52);
    hoodDeck.rotation.x = 0.05;
    bodyGroup.add(hoodDeck);
    const hoodGrille = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 0.96), pal.grille);
    hoodGrille.rotation.x = -Math.PI / 2 + 0.05;
    hoodGrille.position.set(0.18, 1.285, -1.52);
    bodyGroup.add(hoodGrille);

    const sideExhaust = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.24, 0.72), pal.grille);
    sideExhaust.position.set(1.25, 1.06, -1.46);
    bodyGroup.add(sideExhaust);

    // Rear hull troop/ammo clamshell hatch doors
    for (const sx of [-0.42, 0.42]) {
      const door = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.62, 0.09), pal.armorDark));
      door.position.set(sx, 0.9, 2.63);
      bodyGroup.add(door);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.05), pal.steel);
      handle.position.set(sx * 0.35, 0.9, 2.69);
      bodyGroup.add(handle);
    }

    // 6-heavy-road-wheel closed-loop track assemblies
    addTankTrackAssembly(rig, root, bodyGroup, {
      trackX: 1.4,
      trackWidth: 0.58,
      length: 5.06,
      roadWheelCount: 6,
      roadWheelRadius: 0.33,
      roadWheelY: 0.42,
      idlerZ: -2.32,
      sprocketZ: 2.28,
      endWheelY: 0.54,
      endWheelRadius: 0.27,
      wheelPaintMat: paintMat,
      palette: pal,
      showReturnRollers: true,
    });

    // Heavy angular modular composite side skirts (thick sloped blocks)
    for (const sx of [-1, 1] as const) {
      const innerSkirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 5.04), pal.armorDark));
      innerSkirt.position.set(sx * 1.66, 0.82, 0);
      bodyGroup.add(innerSkirt);

      for (let i = 0; i < 6; i++) {
        const sz = -2.02 + i * 0.81;
        const mod = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.48, 0.74), paintMat));
        mod.position.set(sx * 1.72, 0.82, sz);
        bodyGroup.add(mod);
        const step = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.62), pal.armorDark);
        step.position.set(sx * 1.78, 0.66, sz);
        bodyGroup.add(step);
      }
    }

    // Turret shifted noticeably REARWARD (authentic Merkava front-engine layout!)
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.28, 0.36);

    // Razor-thin flying-saucer / diamond-wedge Merkava Mk.4 turret
    const turretProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.56, 0.14], // angled bustle tail (+Z)
      [-1.48, 0.56],
      [0.36, 0.6],
      [1.46, 0.28], // ultra-sharp sloping front knife-edge (-Z)
      [1.44, 0.14],
      [0.72, 0],
      [-1.08, 0],
    ];
    turret.add(buildArmoredWedge(turretProfile, 2.38, 0.12, 0.05, paintMat));

    // Wide flared diamond side cheek modules + Trophy APS radar flats & interceptors
    for (const sx of [-1, 1] as const) {
      const wing = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.36, 1.88), paintMat));
      wing.position.set(sx * 1.28, 0.28, -0.06);
      wing.rotation.z = sx * 0.22;
      turret.add(wing);

      // Trophy APS ("Windbreaker") launcher pod on mid-side turret with armored mount strut
      const trophyMount = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.56), pal.armorDark);
      trophyMount.position.set(sx * 1.38, 0.28, 0.38);
      turret.add(trophyMount);
      const trophyPod = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.3, 0.4), pal.steel));
      trophyPod.position.set(sx * 1.5, 0.38, 0.38);
      turret.add(trophyPod);
      const trophyDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 10), pal.gunMetal);
      trophyDrum.rotation.z = Math.PI / 2;
      trophyDrum.position.set(sx * 1.64, 0.38, 0.38);
      turret.add(trophyDrum);

      // Flat angled EL/M-2133 APS radar panels (front & rear corners)
      for (const rz of [-0.94, 0.96]) {
        const radar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.32), pal.armorDark);
        radar.position.set(sx * 1.26, 0.36, rz);
        radar.rotation.y = sx * (rz < 0 ? -0.58 : 0.58);
        turret.add(radar);
      }

      // 6-tube smoke grenade launcher racks
      addSmokeLauncherBank(turret, new THREE.Vector3(sx * 1.06, 0.36, -0.96), sx, 6, pal);
    }

    // Iconic rear ball-and-chain anti-RPG skirt hanging under bustle
    const chainBar = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.05, 0.05), pal.steel);
    chainBar.position.set(0, 0.14, 1.56);
    turret.add(chainBar);
    for (let i = 0; i < 12; i++) {
      const cx = -0.98 + (i / 11) * 1.96;
      const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.36, 5), pal.gunMetal);
      chain.position.set(cx, -0.04, 1.56);
      turret.add(chain);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(0.048, 7, 7), pal.gunMetal);
      ball.position.set(cx, -0.24, 1.56);
      turret.add(ball);
    }

    // Commander sight + dual roof machine guns + 60mm mortar cap
    addCommanderSight(turret, new THREE.Vector3(0.56, 0.58, -0.46), pal, true);

    const mortarCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), pal.gunMetal);
    mortarCap.position.set(0.08, 0.62, 0.32);
    turret.add(mortarCap);

    // Twin roof MGs (Commander remote + Loader pintle)
    addRoofMachineGun(turret, new THREE.Vector3(0.62, 0.62, 0.18), pal, true);
    addRoofMachineGun(turret, new THREE.Vector3(-0.62, 0.6, 0.24), pal, false);

    // 120mm MG253 smoothbore cannon
    addTankCannon(turret, {
      y: 0.24,
      mantletZ: -1.42,
      mantletW: 0.72,
      mantletH: 0.34,
      barrelLength: 2.86,
      barrelRadius: 0.102,
      evacPosRatio: 0.36,
      evacRadiusScale: 1.62,
      evacLength: 0.68,
      hasThermalBands: true,
      coaxOffsetX: 0.24,
      barrelMat: paintMat,
      evacMat: pal.armorDark,
      palette: pal,
    });

    addTankDetails(turret, {
      antennas: [
        [-0.98, 0.54, 1.38, 1.56],
        [0.98, 0.54, 1.38, 1.56],
      ],
      palette: pal,
    });
    bodyGroup.add(turret);

    addTankDetails(bodyGroup, {
      antennas: [],
      towZFront: -2.56,
      towZRear: 2.6,
      towY: 0.68,
      towX: 0.76,
      palette: pal,
    });

    addTankLights(rig, bodyGroup, {
      frontX: 1.02,
      frontY: 0.96,
      frontZ: -2.44,
      rearX: 1.0,
      rearY: 0.94,
      rearZ: 2.58,
      palette: pal,
    });

    addDecalPlate(rig, bodyGroup, 1.24, 0.32, new THREE.Vector3(1.24, 1.56, 0.78), Math.PI / 2);
  },
};

export default objectPlugin;
