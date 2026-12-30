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
  order: 15,
  id: 'tank_t90',
  name: 'T-90M Proryv',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#3f4f38',
  defaultScale: 1,
  halfExtents: { x: 1.62, y: 1.28, z: 2.58 },
  mass: 13800,
  maxSpeed: 22,
  soundClass: 'truck',
  tags: ['tank', 't90', 't90m', 'rusia', 'era', 'militer', 'tempur', 'meriam'],
  description:
    'Tank tempur utama T-90M Proryv berprofil rendah dengan blok ERA Relikt penuh, armor slat belakang, 2 drum bahan bakar eksternal, pisau dozer depan, pod optik, dan meriam 125mm 2A46M-5.',
  build3D({ rig, root, bodyGroup, paintMat }) {
    applyTankArmorFinish(paintMat);
    const pal = createTankPalette('#2d3828', '#ef4444');

    // Compact, low-profile Soviet/Russian MBT hull (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.28, 0.5],
      [-2.34, 1.02],
      [-1.02, 1.12],
      [1.22, 1.08],
      [2.34, 0.72],
      [2.22, 0.5],
    ];
    bodyGroup.add(buildArmoredWedge(hullProfile, 2.16, 0.06, 0.04, paintMat));

    // Self-entrenching front dozer/plow blade tucked under lower glacis
    const plowBlade = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 0.14), pal.armorDark));
    plowBlade.position.set(0, 0.5, -2.38);
    plowBlade.rotation.x = 0.28;
    bodyGroup.add(plowBlade);

    // Thick overlapping Relikt ERA reactive armor bricks on front glacis
    for (let row = 0; row < 2; row++) {
      for (const ex of [-0.74, -0.37, 0, 0.37, 0.74]) {
        const brick = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.09, 0.36), pal.armorDark));
        brick.position.set(ex, 0.8 + row * 0.14, -2.14 + row * 0.34);
        brick.rotation.x = 0.34;
        bodyGroup.add(brick);
      }
    }

    // Center driver hatch & V-splash guard on front glacis
    const vSplash = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.08, 0.06), pal.steel));
    vSplash.position.set(0, 1.05, -1.62);
    bodyGroup.add(vSplash);

    // Rear engine deck louvered radiator grille
    const engineDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 1.06), pal.armorDark));
    engineDeck.position.set(0, 1.12, 1.48);
    bodyGroup.add(engineDeck);
    const grilleTop = new THREE.Mesh(new THREE.PlaneGeometry(1.64, 0.86), pal.grille);
    grilleTop.rotation.x = -Math.PI / 2;
    grilleTop.position.set(0, 1.175, 1.48);
    bodyGroup.add(grilleTop);

    // Signature twin external cylindrical rear fuel drums (200L)
    for (const dx of [-0.56, 0.56]) {
      const drum = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.86, 12), pal.armorDark));
      drum.rotation.z = Math.PI / 2;
      drum.position.set(dx, 1.02, 2.38);
      bodyGroup.add(drum);
      for (const bx of [-0.28, 0.28]) {
        const strap = new THREE.Mesh(new THREE.CylinderGeometry(0.252, 0.252, 0.045, 12), pal.steel);
        strap.rotation.z = Math.PI / 2;
        strap.position.set(dx + bx, 1.02, 2.38);
        bodyGroup.add(strap);
      }
    }

    // 6-road-wheel compact track assemblies
    addTankTrackAssembly(rig, root, bodyGroup, {
      trackX: 1.32,
      trackWidth: 0.54,
      length: 4.68,
      roadWheelCount: 6,
      roadWheelRadius: 0.315,
      roadWheelY: 0.405,
      idlerZ: -2.08,
      sprocketZ: 2.08,
      endWheelY: 0.52,
      endWheelRadius: 0.255,
      wheelPaintMat: paintMat,
      palette: pal,
      showReturnRollers: true,
    });

    // Heavy Relikt ERA armored side skirts + rear slat bar cage
    for (const sx of [-1, 1] as const) {
      const rubberFlap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.38, 4.54), pal.rubber));
      rubberFlap.position.set(sx * 1.56, 0.72, 0);
      bodyGroup.add(rubberFlap);

      // Front thick Relikt ERA side bags/bricks
      for (let i = 0; i < 4; i++) {
        const sz = -1.78 + i * 0.64;
        const eraPanel = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.38, 0.58), paintMat));
        eraPanel.position.set(sx * 1.6, 0.86, sz);
        bodyGroup.add(eraPanel);
      }

      // Rear hull slat/cage bar armor
      for (let b = 0; b < 4; b++) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 1.34), pal.steel);
        bar.position.set(sx * 1.62, 0.7 + b * 0.1, 1.48);
        bodyGroup.add(bar);
      }
    }

    // Low-profile welded clamshell turret wrapped in Relikt ERA wedges
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.14, -0.02);

    const turretBody = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.16, 1.36, 0.52, 10), paintMat));
    turretBody.scale.set(1.04, 1.0, 1.18);
    turretBody.position.set(0, 0.26, 0.08);
    turret.add(turretBody);

    // Flat top turret roof plate + rear bustle ammo module (T-90M signature)
    const bustleBox = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.44, 0.84), pal.armorDark));
    bustleBox.position.set(0, 0.28, 1.46);
    turret.add(bustleBox);

    // Rear turret slat/cage armor curtain wrapping behind bustle
    for (let r = 0; r < 5; r++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.03, 0.035), pal.steel);
      slat.position.set(0, 0.1 + r * 0.09, 1.98);
      turret.add(slat);
    }

    // Sloped Relikt ERA cheek wedges (distinctive "arrowhead" Russian wrap)
    for (const sx of [-1, 1] as const) {
      const eraCheek = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.36, 0.86), pal.armorDark));
      eraCheek.position.set(sx * 0.72, 0.28, -0.96);
      eraCheek.rotation.y = sx * -0.46;
      eraCheek.rotation.x = 0.16;
      turret.add(eraCheek);

      const sideEra = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.34, 1.42), pal.armorDark));
      sideEra.position.set(sx * 1.24, 0.28, 0.34);
      turret.add(sideEra);

      // Flanking electro-optical dazzler / sensor pods (glowing dark red glass inside hood)
      const pod = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.2), pal.gunMetal));
      pod.position.set(sx * 0.48, 0.32, -1.24);
      turret.add(pod);
      const podLens = new THREE.Mesh(
        new THREE.CircleGeometry(0.075, 10),
        new THREE.MeshStandardMaterial({
          color: '#7f1d1d',
          emissive: '#dc2626',
          emissiveIntensity: 0.42,
          roughness: 0.15,
          metalness: 0.6,
        }),
      );
      podLens.rotation.y = Math.PI;
      podLens.position.set(sx * 0.48, 0.32, -1.345);
      turret.add(podLens);

      // 6-tube smoke grenade launcher racks
      addSmokeLauncherBank(turret, new THREE.Vector3(sx * 1.12, 0.36, -0.58), sx, 6, pal);
    }

    // Deep-wading snorkel tube strapped across rear turret side
    const snorkel = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 1.56, 10), pal.steel));
    snorkel.rotation.z = Math.PI / 2;
    snorkel.position.set(0, 0.56, 1.18);
    turret.add(snorkel);

    // Sosna-U gunner thermal sight + Commander panoramic sight + cupola
    const sosna = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.22, 0.3), pal.armorDark));
    sosna.position.set(-0.56, 0.62, -0.52);
    turret.add(sosna);
    const sosnaGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.12), pal.opticGlass);
    sosnaGlass.rotation.y = Math.PI;
    sosnaGlass.position.set(-0.56, 0.62, -0.675);
    turret.add(sosnaGlass);

    addCommanderSight(turret, new THREE.Vector3(0.46, 0.52, -0.26), pal, false);

    // Remote-controlled Kord 12.7mm heavy machine gun station
    addRoofMachineGun(turret, new THREE.Vector3(0.56, 0.56, 0.24), pal, true);

    // 125mm 2A46M-5 smoothbore cannon
    addTankCannon(turret, {
      y: 0.28,
      mantletZ: -1.26,
      mantletW: 0.62,
      mantletH: 0.36,
      barrelLength: 2.92,
      barrelRadius: 0.106,
      evacPosRatio: 0.38,
      evacRadiusScale: 1.66,
      evacLength: 0.72,
      hasThermalBands: true,
      coaxOffsetX: 0.22,
      barrelMat: pal.gunMetal,
      evacMat: pal.armorDark,
      palette: pal,
    });

    addTankDetails(turret, {
      antennas: [[-0.86, 0.52, 1.44, 1.5]],
      palette: pal,
    });
    bodyGroup.add(turret);

    addTankDetails(bodyGroup, {
      antennas: [],
      towZFront: -2.38,
      towZRear: 2.38,
      towY: 0.62,
      towX: 0.7,
      palette: pal,
    });

    addTankLights(rig, bodyGroup, {
      frontX: 0.92,
      frontY: 0.92,
      frontZ: -2.26,
      rearX: 0.92,
      rearY: 0.84,
      rearZ: 2.34,
      palette: pal,
    });

    addDecalPlate(rig, bodyGroup, 1.08, 0.3, new THREE.Vector3(1.18, 1.42, 0.36), Math.PI / 2);
  },
};

export default objectPlugin;
