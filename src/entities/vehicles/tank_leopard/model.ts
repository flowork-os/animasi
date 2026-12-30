import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  applyTankArmorFinish,
  createTankPalette,
  addTankTrackAssembly,
  addSmokeLauncherBank,
  addTurretBasketRack,
  addTankCannon,
  addRoofMachineGun,
  addCommanderSight,
  addTankDetails,
  addTankLights,
  buildArmoredWedge,
} from '../../../engine/realisticTankParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 14,
  id: 'tank_leopard',
  name: 'Leopard 2A7+',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#4f5d3b',
  defaultScale: 1,
  halfExtents: { x: 1.72, y: 1.4, z: 2.94 },
  mass: 16200,
  maxSpeed: 24,
  soundClass: 'truck',
  tags: ['tank', 'leopard', '2a7', 'jerman', 'nato', 'militer', 'tempur', 'meriam'],
  description:
    'Tank tempur utama Leopard 2A7+ dengan moncong turret arrowhead wedge tajam, skirt baja modular, periskop PERI R17A3, rak belakang, dan meriam panjang 120mm L/55.',
  build3D({ rig, root, bodyGroup, paintMat }) {
    applyTankArmorFinish(paintMat);
    const pal = createTankPalette('#354026', '#eab308');

    // Long, crisp European MBT composite hull (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.68, 0.54],
      [-2.74, 1.06],
      [-1.12, 1.24],
      [1.42, 1.22],
      [2.68, 0.94],
      [2.56, 0.52],
    ];
    bodyGroup.add(buildArmoredWedge(hullProfile, 2.34, 0.06, 0.04, paintMat));

    // Add-on thick front hull nose composite slab (2A7+ upgrade)
    const frontAddOn = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.28, 0.62), pal.armorDark));
    frontAddOn.position.set(0, 0.88, -2.42);
    frontAddOn.rotation.x = 0.24;
    bodyGroup.add(frontAddOn);

    // Driver offset right-side periscope housing
    const driverHood = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.44), pal.armorDark));
    driverHood.position.set(0.56, 1.16, -1.78);
    bodyGroup.add(driverHood);
    for (const px of [0.42, 0.56, 0.7]) {
      const peri = new THREE.Mesh(new THREE.PlaneGeometry(0.09, 0.05), pal.opticGlass);
      peri.rotation.y = Math.PI;
      peri.position.set(px, 1.18, -2.01);
      bodyGroup.add(peri);
    }

    // Rear engine deck twin circular fan grilles & side radiator boxes
    const rearDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.16, 0.12, 1.44), pal.armorDark));
    rearDeck.position.set(0, 1.23, 1.84);
    bodyGroup.add(rearDeck);
    for (const gx of [-0.58, 0.58]) {
      const fanRing = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 14), pal.steel);
      fanRing.position.set(gx, 1.3, 1.72);
      bodyGroup.add(fanRing);
      const fanMesh = new THREE.Mesh(new THREE.CircleGeometry(0.36, 14), pal.grille);
      fanMesh.rotation.x = -Math.PI / 2;
      fanMesh.position.set(gx, 1.325, 1.72);
      bodyGroup.add(fanMesh);
    }

    // Twin armored rear exhaust outlets
    for (const ex of [-0.88, 0.88]) {
      const exGrille = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.24, 0.08), pal.grille);
      exGrille.position.set(ex, 0.88, 2.74);
      bodyGroup.add(exGrille);
    }

    // 7-road-wheel closed-loop realistic track assemblies
    addTankTrackAssembly(rig, root, bodyGroup, {
      trackX: 1.38,
      trackWidth: 0.58,
      length: 5.26,
      roadWheelCount: 7,
      roadWheelRadius: 0.325,
      roadWheelY: 0.415,
      idlerZ: -2.44,
      sprocketZ: 2.42,
      endWheelY: 0.56,
      endWheelRadius: 0.275,
      wheelPaintMat: paintMat,
      palette: pal,
      showReturnRollers: true,
    });

    // Heavy stepped composite side skirts (thick front blocks + thinner rear plates)
    for (const sx of [-1, 1] as const) {
      const skirtBack = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 5.24), pal.armorDark));
      skirtBack.position.set(sx * 1.66, 0.81, 0);
      bodyGroup.add(skirtBack);

      for (let i = 0; i < 8; i++) {
        const sz = -2.26 + i * 0.645;
        const heavy = i <= 2;
        const panel = shadow(
          new THREE.Mesh(
            new THREE.BoxGeometry(heavy ? 0.16 : 0.075, heavy ? 0.52 : 0.44, 0.59),
            heavy ? pal.armorDark : paintMat,
          ),
        );
        panel.position.set(sx * (heavy ? 1.72 : 1.7), heavy ? 0.8 : 0.83, sz);
        bodyGroup.add(panel);
      }

      const mudFlap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.44), pal.rubber));
      mudFlap.position.set(sx * 1.38, 0.94, -2.62);
      mudFlap.rotation.x = 0.42;
      bodyGroup.add(mudFlap);
    }

    // Leopard 2A7+ iconic arrowhead wedge turret
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.28, -0.02);

    const turretCoreProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.72, 0.06], // long flat bustle (+Z)
      [-1.68, 0.64],
      [0.86, 0.64],
      [1.12, 0.4],
      [1.12, 0.04],
    ];
    turret.add(buildArmoredWedge(turretCoreProfile, 2.24, 0.08, 0.04, paintMat));

    // Signature steep arrowhead hollow composite wedge armor cheeks flanking mantlet
    const wedgeProfile: ReadonlyArray<readonly [number, number]> = [
      [0.0, 0.02],
      [0.0, 0.62],
      [0.86, 0.32],
      [0.14, 0.02],
    ];
    for (const sx of [-1, 1] as const) {
      const wedge = buildArmoredWedge(wedgeProfile, 0.7, 0.05, 0.025, paintMat);
      wedge.position.set(sx * 0.68, 0.02, -1.04);
      wedge.rotation.y = sx * -0.26;
      turret.add(wedge);

      // Subtle vertical seam line on wedge side
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.5, 0.025), pal.gunMetal);
      seam.position.set(sx * 1.04, 0.32, -1.0);
      turret.add(seam);

      // Rear side storage boxes + smoke launcher banks tucked behind arrowhead cheeks
      const box = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 1.38), pal.armorDark));
      box.position.set(sx * 1.22, 0.35, 0.88);
      turret.add(box);

      addSmokeLauncherBank(turret, new THREE.Vector3(sx * 1.18, 0.38, -0.22), sx, 8, pal);
    }

    // EMES 15 recessed armored gunner primary sight shutter
    const emes = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.24, 0.24), pal.armorDark));
    emes.position.set(0.58, 0.58, -1.04);
    turret.add(emes);
    const emesGlass = new THREE.Mesh(new THREE.PlaneGeometry(0.24, 0.14), pal.opticGlass);
    emesGlass.rotation.y = Math.PI;
    emesGlass.position.set(0.58, 0.58, -1.165);
    turret.add(emesGlass);

    // Tall PERI R17A3 panoramic commander sight on left-rear roof
    addCommanderSight(turret, new THREE.Vector3(-0.56, 0.64, -0.26), pal, true);

    // Commander cupola + Loader hatch + pintle MG3
    const cmdCupola = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.33, 0.12, 12), pal.armorDark));
    cmdCupola.position.set(0.56, 0.68, 0.22);
    turret.add(cmdCupola);
    const ldrHatch = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 12), pal.armorDark));
    ldrHatch.position.set(-0.56, 0.68, 0.42);
    turret.add(ldrHatch);

    addRoofMachineGun(turret, new THREE.Vector3(-0.56, 0.72, 0.42), pal, false);

    // Rear bustle steel basket rack
    addTurretBasketRack(turret, 2.08, 0.38, 0.6, 2.04, 0.2, pal);

    // Ultra-long Rheinmetall 120mm L/55 smoothbore cannon (iconic Leopard length!)
    addTankCannon(turret, {
      y: 0.32,
      mantletZ: -1.18,
      mantletW: 0.78,
      mantletH: 0.42,
      barrelLength: 3.55,
      barrelRadius: 0.1,
      evacPosRatio: 0.32,
      evacRadiusScale: 1.62,
      evacLength: 0.74,
      hasThermalBands: true,
      coaxOffsetX: 0.26,
      barrelMat: pal.gunMetal,
      evacMat: paintMat,
      palette: pal,
    });

    // Twin rear angled whip antennas
    addTankDetails(turret, {
      antennas: [
        [-0.96, 0.64, 1.48, 1.62],
        [0.96, 0.64, 1.48, 1.62],
      ],
      palette: pal,
    });
    bodyGroup.add(turret);

    addTankDetails(bodyGroup, {
      antennas: [],
      towZFront: -2.72,
      towZRear: 2.72,
      towY: 0.66,
      towX: 0.76,
      palette: pal,
    });

    addTankLights(rig, bodyGroup, {
      frontX: 1.0,
      frontY: 0.96,
      frontZ: -2.58,
      rearX: 1.0,
      rearY: 0.98,
      rearZ: 2.68,
      palette: pal,
    });

    addDecalPlate(rig, bodyGroup, 1.24, 0.34, new THREE.Vector3(1.22, 1.64, 0.72), Math.PI / 2);
  },
};

export default objectPlugin;
