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
  order: 13,
  id: 'tank_abrams',
  name: 'M1A2 Abrams',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#c2a36b',
  defaultScale: 1,
  halfExtents: { x: 1.72, y: 1.38, z: 2.86 },
  mass: 16500,
  maxSpeed: 23,
  soundClass: 'truck',
  tags: ['tank', 'abrams', 'm1a2', 'militer', 'tempur', 'meriam', 'amerika'],
  description:
    'Tank tempur utama M1A2 Abrams SEP v3 dengan 7 road wheel ganda, skirt baja Chobham, rak bustle belakang, RWS CROWS II, penglihatan termal CITV, dan meriam 120mm M256.',
  build3D({ rig, root, bodyGroup, paintMat }) {
    applyTankArmorFinish(paintMat);
    const pal = createTankPalette('#8f7548', '#f97316');

    // Low, wide sloped composite hull (+shapeX -> -worldZ front)
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [-2.62, 0.54],
      [-2.68, 1.12],
      [-1.18, 1.24],
      [1.36, 1.18],
      [2.64, 0.88],
      [2.52, 0.52],
    ];
    bodyGroup.add(buildArmoredWedge(hullProfile, 2.34, 0.06, 0.04, paintMat));

    // Lower front glacis applique plate + driver center hatch & periscopes
    const lowerGlacis = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.36, 0.2), pal.armorDark));
    lowerGlacis.position.set(0, 0.66, -2.54);
    lowerGlacis.rotation.x = -0.45;
    bodyGroup.add(lowerGlacis);

    const driverHood = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.14, 0.54), pal.armorDark));
    driverHood.position.set(0, 1.14, -1.78);
    bodyGroup.add(driverHood);
    for (const px of [-0.18, 0, 0.18]) {
      const peri = new THREE.Mesh(new THREE.PlaneGeometry(0.11, 0.05), pal.opticGlass);
      peri.rotation.y = Math.PI;
      peri.position.set(px, 1.17, -2.055);
      bodyGroup.add(peri);
    }

    // Rear turbine engine deck louvered grilles + exhaust vents
    const rearDeck = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.1, 1.38), pal.armorDark));
    rearDeck.position.set(0, 1.22, 1.82);
    bodyGroup.add(rearDeck);
    for (const gx of [-0.62, 0.62]) {
      const grille = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 1.16), pal.grille);
      grille.rotation.x = -Math.PI / 2;
      grille.position.set(gx, 1.275, 1.84);
      bodyGroup.add(grille);
    }
    // Signature wide rear turbine exhaust grille panel
    const exhaustBay = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.42, 0.1), pal.grille);
    exhaustBay.position.set(0, 0.86, 2.66);
    bodyGroup.add(exhaustBay);

    // 7-road-wheel closed-loop realistic track assemblies
    addTankTrackAssembly(rig, root, bodyGroup, {
      trackX: 1.38,
      trackWidth: 0.58,
      length: 5.18,
      roadWheelCount: 7,
      roadWheelRadius: 0.325,
      roadWheelY: 0.415,
      idlerZ: -2.38,
      sprocketZ: 2.38,
      endWheelY: 0.56,
      endWheelRadius: 0.275,
      wheelPaintMat: paintMat,
      palette: pal,
      showReturnRollers: true,
    });

    // Heavy Chobham hinged ballistic side skirts (7 segments each side)
    for (const sx of [-1, 1] as const) {
      const baseSkirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 5.16), pal.armorDark));
      baseSkirt.position.set(sx * 1.66, 0.8, 0);
      bodyGroup.add(baseSkirt);

      for (let i = 0; i < 7; i++) {
        const sz = -2.14 + i * 0.715;
        const isFrontHeavy = i <= 2;
        const panel = shadow(
          new THREE.Mesh(
            new THREE.BoxGeometry(isFrontHeavy ? 0.11 : 0.08, isFrontHeavy ? 0.5 : 0.44, 0.65),
            paintMat,
          ),
        );
        panel.position.set(sx * (isFrontHeavy ? 1.72 : 1.7), isFrontHeavy ? 0.79 : 0.82, sz);
        bodyGroup.add(panel);

        // Hinge bracket bar at top edge of each skirt panel
        const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.16), pal.steel);
        hinge.position.set(sx * 1.73, 1.04, sz);
        bodyGroup.add(hinge);
      }

      // Sloped front mudguard fender
      const fender = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.07, 0.48), pal.armorDark));
      fender.position.set(sx * 1.38, 0.99, -2.56);
      fender.rotation.x = 0.32;
      bodyGroup.add(fender);
    }

    // Iconic wide, slab-sided angular Abrams turret
    const turret = new THREE.Group();
    turret.name = 'tank_turret';
    turret.position.set(0, 1.26, -0.06);

    const turretProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.78, 0.14], // long overhanging bustle rear (+Z)
      [-1.72, 0.62],
      [0.64, 0.66],
      [1.46, 0.42], // steeply sloped front cheeks (-Z)
      [1.36, 0.06],
      [-1.28, 0],
    ];
    turret.add(buildArmoredWedge(turretProfile, 2.28, 0.1, 0.04, paintMat));

    // Left/right thick angled cheek composite armor plates
    for (const sx of [-1, 1] as const) {
      const cheek = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.56, 1.32), paintMat));
      cheek.position.set(sx * 0.94, 0.32, -0.68);
      cheek.rotation.y = sx * -0.22;
      turret.add(cheek);

      // Side stowage bustle sponsons + grab rails
      const sponson = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.38, 1.56), pal.armorDark));
      sponson.position.set(sx * 1.22, 0.36, 0.88);
      turret.add(sponson);

      // 6-tube smoke grenade launcher banks flanking turret cheeks
      addSmokeLauncherBank(turret, new THREE.Vector3(sx * 1.06, 0.42, -1.04), sx, 6, pal);

      // Bustle rear CIP (Combat Identification Panel) louver box
      const cip = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.42), pal.bronze);
      cip.position.set(sx * 1.35, 0.36, 0.48);
      turret.add(cip);
    }

    // Rear bustle storage rack (tubular steel basket + stowed tarp)
    addTurretBasketRack(turret, 2.16, 0.38, 0.58, 2.08, 0.2, pal);

    // Armored bustle APU box hanging beside left rear
    const apu = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.32, 0.34), pal.steel));
    apu.position.set(-0.62, 0.28, 1.84);
    turret.add(apu);

    // Gunner Primary Sight (GPS) doghouse on right turret roof
    const gps = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.42), pal.armorDark));
    gps.position.set(0.62, 0.72, -0.78);
    turret.add(gps);
    const gpsDoor = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.16), pal.opticGlass);
    gpsDoor.rotation.y = Math.PI;
    gpsDoor.position.set(0.62, 0.72, -0.995);
    turret.add(gpsDoor);

    // CITV panoramic thermal sight on left front roof
    addCommanderSight(turret, new THREE.Vector3(-0.64, 0.64, -0.58), pal, true);

    // Commander cupola + Loader hatch
    const cmdCupola = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.35, 0.14, 12), pal.armorDark));
    cmdCupola.position.set(0.54, 0.7, 0.26);
    turret.add(cmdCupola);
    const ldrHatch = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.09, 12), pal.armorDark));
    ldrHatch.position.set(-0.56, 0.68, 0.24);
    turret.add(ldrHatch);

    // CROWS II Remote Weapon Station (M2HB .50 cal)
    addRoofMachineGun(turret, new THREE.Vector3(0.54, 0.77, 0.22), pal, true);

    // 120mm M256 smoothbore cannon w/ thermal sleeve bands & eccentric evacuator
    addTankCannon(turret, {
      y: 0.36,
      mantletZ: -1.42,
      mantletW: 0.86,
      mantletH: 0.44,
      barrelLength: 2.98,
      barrelRadius: 0.102,
      evacPosRatio: 0.34,
      evacRadiusScale: 1.65,
      evacLength: 0.72,
      hasThermalBands: true,
      coaxOffsetX: 0.28,
      barrelMat: paintMat,
      evacMat: pal.armorDark,
      palette: pal,
    });

    // Twin whip antennas & front/rear tow shackles
    addTankDetails(turret, {
      antennas: [
        [-0.94, 0.64, 1.48, 1.55],
        [0.94, 0.64, 1.48, 1.55],
      ],
      palette: pal,
    });
    bodyGroup.add(turret);

    addTankDetails(bodyGroup, {
      antennas: [],
      towZFront: -2.68,
      towZRear: 2.68,
      towY: 0.68,
      towX: 0.76,
      palette: pal,
    });

    addTankLights(rig, bodyGroup, {
      frontX: 1.02,
      frontY: 1.02,
      frontZ: -2.52,
      rearX: 0.98,
      rearY: 0.96,
      rearZ: 2.64,
      palette: pal,
    });

    addDecalPlate(rig, bodyGroup, 1.32, 0.34, new THREE.Vector3(1.22, 1.62, 0.72), Math.PI / 2);
  },
};

export default objectPlugin;
