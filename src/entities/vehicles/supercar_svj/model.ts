import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { addDecalPlate, mat, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addProWheelPair,
  addWingMirror,
  buildProfileExtrude,
  getCarbonTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 1,
  id: 'supercar_svj',
  name: 'Aventador SVJ',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#facc15',
  defaultScale: 1,
  halfExtents: { x: 1.06, y: 0.62, z: 2.48 },
  mass: 1525,
  maxSpeed: 48,
  soundClass: 'sedan',
  tags: ['supercar', 'hypercar', 'lamborghini', 'aventador', 'svj', 'balap', 'utama', 'realistis'],
  description:
    'Hypercar V12 bersiluet baji tajam dengan intake samping bumerang, sayap GT carbon, Y-DRL LED, dan knalpot titanium ganda.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const carbonMat = mat('#1c222b', 0.36, 0.45, { map: getCarbonTexture() });
    const matteBlack = mat('#0e1218', 0.78, 0.15);
    const titanium = mat('#a8a29e', 0.24, 0.92);
    const goldV12 = mat('#d97706', 0.32, 0.85);
    const yDrlMat = mat('#f8fafc', 0.15, 0.08, {
      emissive: new THREE.Color('#fffbe6'),
      emissiveIntensity: 0.7,
    });
    const tailLedMat = mat('#ef4444', 0.18, 0.08, {
      emissive: new THREE.Color('#ff1e1e'),
      emissiveIntensity: 0.8,
    });
    const amberMat = mat('#f59e0b', 0.22, 0.05, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0,
    });
    const revMat = mat('#e2e8f0', 0.18, 0.08, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });

    // 1. Razor-low V12 Italian wedge main monocoque (ExtrudeGeometry side profile, +shapeX = front -Z)
    // Kept strictly BELOW the greenhouse beltline so the dark tinted glass canopy sits prominently on top!
    const hullProfile: ReadonlyArray<readonly [number, number]> = [
      [2.38, 0.22], // nose tip splitter edge
      [2.44, 0.34], // aggressive front beak
      [2.16, 0.56], // nose crease
      [1.42, 0.72], // low hood slope
      [0.86, 0.78], // base of windshield (beltline)
      [-0.55, 0.84], // waist beltline rising toward rear haunches
      [-1.58, 0.89], // engine deck crest
      [-2.32, 0.76], // tail lip
      [-2.38, 0.42], // rear fascia bottom
      [-2.18, 0.24], // diffuser tuck
      [2.38, 0.22],
    ];
    const hullGeo = buildProfileExtrude(hullProfile, 1.98, 0.065, 0.04, 3);
    const hull = shadow(new THREE.Mesh(hullGeo, paintMat));
    bodyGroup.add(hull);

    // Sculpted flared rear haunches (wider aggressive hips over rear tires!)
    const haunchGeo = new THREE.BoxGeometry(0.24, 0.48, 2.05);
    for (const s of [-1, 1]) {
      const haunch = shadow(new THREE.Mesh(haunchGeo, paintMat));
      haunch.position.set(s * 0.96, 0.52, 1.12);
      haunch.rotation.y = s * 0.03;
      bodyGroup.add(haunch);

      // Front fender muscle creases above front wheels
      const frontFender = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 1.38), paintMat));
      frontFender.position.set(s * 0.92, 0.46, -1.35);
      bodyGroup.add(frontFender);

      // Carbon side skirt aero blade
      const skirt = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 2.2), carbonMat));
      skirt.position.set(s * 1.03, 0.21, 0.02);
      bodyGroup.add(skirt);

      // Iconic polygonal boomerang side air intake scoop
      const scoopOuter = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.78), matteBlack);
      scoopOuter.position.set(s * 0.99, 0.6, 0.62);
      scoopOuter.rotation.x = -0.14;
      bodyGroup.add(scoopOuter);

      const scoopBlade = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.045, 0.56), carbonMat);
      scoopBlade.position.set(s * 1.01, 0.61, 0.62);
      scoopBlade.rotation.x = -0.14;
      bodyGroup.add(scoopBlade);

      // Recessed dark wheel-well backing so tires sit cleanly inside carved arches
      for (const wz of [-1.36, 1.36]) {
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.39, 0.39, 0.32, 16), matteBlack);
        well.rotation.z = Math.PI / 2;
        well.position.set(s * 0.88, wz < 0 ? 0.34 : 0.37, wz);
        bodyGroup.add(well);
      }

      // Scissor door diagonal cutline accent
      const seam = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.36, 0.02), matteBlack);
      seam.position.set(s * 1.0, 0.56, -0.58);
      seam.rotation.x = 0.32;
      bodyGroup.add(seam);
    }

    // 2. Crisp dark-tinted glass greenhouse canopy sitting prominently ABOVE the beltline!
    const darkGlass = mat('#0f172a', 0.08, 0.85, { transparent: true, opacity: 0.9 });
    const canopyProfile: ReadonlyArray<readonly [number, number]> = [
      [0.92, 0.74], // windshield base on cowl
      [0.08, 1.15], // razor-low roof apex
      [-0.74, 1.1], // rear cockpit crest
      [-1.12, 0.82], // sweeping fastback flying buttress
      [0.92, 0.74],
    ];
    const canopyGeo = buildProfileExtrude(canopyProfile, 1.66, 0.045, 0.03, 2);
    const canopy = shadow(new THREE.Mesh(canopyGeo, darkGlass));
    bodyGroup.add(canopy);

    // Body-colored roof panel strip & sleek A-pillars framing the windshield
    const roofCap = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 0.96), paintMat));
    roofCap.position.set(0, 1.155, 0.24);
    bodyGroup.add(roofCap);

    // Subtle light specular reflection strip on the raked windshield glass
    const glShield = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 0.62), glassMat);
    glShield.position.set(0, 0.965, -0.53);
    glShield.rotation.set(Math.PI + 1.08, 0, 0);
    bodyGroup.add(glShield);

    for (const s of [-1, 1]) {
      // Carbon roof snorkel / intake fin behind window
      const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.72), carbonMat);
      snorkel.position.set(s * 0.62, 1.05, 0.82);
      snorkel.rotation.x = -0.18;
      bodyGroup.add(snorkel);

      // Windshield A-pillar
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.88), matteBlack);
      pillar.position.set(s * 0.76, 0.96, -0.45);
      pillar.rotation.x = 0.39;
      bodyGroup.add(pillar);
    }

    // Twin interior bucket seats faintly visible through glass
    const seatMat = mat('#1e293b', 0.82, 0.08);
    for (const sx of [-0.36, 0.36]) {
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.44, 0.36), seatMat);
      seat.position.set(sx, 0.72, 0.12);
      seat.rotation.x = -0.22;
      bodyGroup.add(seat);
    }

    // 3. Exposed V12 Rear Engine Bay Louvers + Gold Intake Plenum!
    const bayWell = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.08), matteBlack);
    bayWell.position.set(0, 0.91, 1.38);
    bayWell.rotation.x = -0.14;
    bodyGroup.add(bayWell);

    for (const sx of [-0.26, 0.26]) {
      const bank = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.82), goldV12);
      bank.position.set(sx, 0.94, 1.36);
      bank.rotation.x = -0.14;
      bodyGroup.add(bank);
    }
    const xBrace = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.04, 0.85), carbonMat);
    xBrace.position.set(0, 0.99, 1.38);
    xBrace.rotation.set(-0.14, 0.48, 0);
    bodyGroup.add(xBrace);
    const xBrace2 = xBrace.clone();
    xBrace2.rotation.y = -0.48;
    bodyGroup.add(xBrace2);

    for (let l = 0; l < 4; l++) {
      const louver = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.025, 0.09), carbonMat);
      louver.position.set(0, 0.99 - l * 0.045, 1.06 + l * 0.24);
      louver.rotation.x = 0.25;
      bodyGroup.add(louver);
    }

    // 4. Aggressive Front Nose: Carbon Splitter + Huge Twin Polygonal Intakes + Y-Shaped LED Headlights
    const splitter = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.08, 0.075, 0.56), carbonMat));
    splitter.position.set(0, 0.19, -2.26);
    bodyGroup.add(splitter);

    for (const s of [-1, 1]) {
      // Deep trapezoidal air intake vent clear of nose bevel
      const intake = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.22), matteBlack);
      intake.position.set(s * 0.62, 0.34, -2.4);
      bodyGroup.add(intake);

      // Front aero fin / canard
      const canard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.34), carbonMat);
      canard.position.set(s * 1.02, 0.28, -2.18);
      canard.rotation.z = s * 0.24;
      bodyGroup.add(canard);

      // Recessed angular headlight pod
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.34), matteBlack);
      pod.position.set(s * 0.66, 0.56, -2.1);
      pod.rotation.set(0.28, s * -0.18, 0);
      bodyGroup.add(pod);

      // Signature Lamborghini Y-shaped LED DRL
      const drlStem = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.04, 0.06), yDrlMat.clone());
      drlStem.position.set(s * 0.66, 0.57, -2.26);
      drlStem.rotation.y = s * -0.18;
      bodyGroup.add(drlStem);

      const drlArm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.036, 0.06), yDrlMat.clone());
      drlArm.position.set(s * 0.78, 0.6, -2.23);
      drlArm.rotation.set(0, s * -0.18, s * 0.62);
      bodyGroup.add(drlArm);

      rig.headlightMeshes.push(drlStem, drlArm);

      // Front amber turn signal slit
      const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.05), amberMat.clone());
      sigF.position.set(s * 0.86, 0.44, -2.42);
      bodyGroup.add(sigF);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigF);
    }

    // Dual hood extractor ducts
    for (const s of [-1, 1]) {
      const vent = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.24), matteBlack);
      vent.position.set(s * 0.36, 0.66, -1.68);
      vent.rotation.x = 0.24;
      bodyGroup.add(vent);
    }

    // 5. Rear Fascia: Swan-Neck SVJ Carbon Wing, Hex Mesh, Y-Taillights, Dual Center-High Exhausts & Diffuser!
    const wingBlade = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.065, 0.42), carbonMat));
    wingBlade.position.set(0, 1.15, 2.26);
    wingBlade.rotation.x = 0.08;
    bodyGroup.add(wingBlade);

    for (const s of [-1, 1]) {
      // Sculpted wing endplates
      const endplate = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.28, 0.48), paintMat));
      endplate.position.set(s * 1.03, 1.14, 2.28);
      bodyGroup.add(endplate);

      // Twin swan-neck wing pylons
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.44, 0.24), carbonMat);
      pylon.position.set(s * 0.36, 0.96, 2.18);
      pylon.rotation.x = 0.24;
      bodyGroup.add(pylon);

      // Rear exhaust vent mesh grill
      const rearVent = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.24, 0.08), matteBlack);
      rearVent.position.set(s * 0.62, 0.64, 2.34);
      bodyGroup.add(rearVent);

      // Triple Y-chevron LED taillights
      const tlMain = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.05, 0.06), tailLedMat.clone());
      tlMain.position.set(s * 0.66, 0.72, 2.38);
      bodyGroup.add(tlMain);
      const tlDiag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.045, 0.06), tailLedMat.clone());
      tlDiag.position.set(s * 0.82, 0.68, 2.38);
      tlDiag.rotation.z = s * -0.58;
      bodyGroup.add(tlDiag);
      rig.taillightMeshes.push(tlMain, tlDiag);

      const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.035, 0.06), amberMat.clone());
      sigR.position.set(s * 0.86, 0.6, 2.38);
      bodyGroup.add(sigR);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);

      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.035, 0.06), revMat.clone());
      rev.position.set(s * 0.46, 0.6, 2.38);
      bodyGroup.add(rev);
      if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
      rig.reverseLightMeshes.push(rev);
    }

    // Center-high dual titanium exhaust tips (signature Aventador SVJ!)
    addExhaustTip(bodyGroup, -0.14, 0.56, 2.38, 0.095, 0.16, titanium);
    addExhaustTip(bodyGroup, 0.14, 0.56, 2.38, 0.095, 0.16, titanium);

    // Massive carbon rear diffuser with 6 vertical aero strakes
    const diffuser = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.18, 0.28), carbonMat));
    diffuser.position.set(0, 0.26, 2.28);
    bodyGroup.add(diffuser);
    for (const fx of [-0.72, -0.44, -0.18, 0.18, 0.44, 0.72]) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.34), carbonMat);
      fin.position.set(fx, 0.25, 2.3);
      bodyGroup.add(fin);
    }

    // Sculpted side wing mirrors & plates
    addWingMirror(bodyGroup, 0.88, 0.81, -0.68, paintMat, carbonMat, 0.92);
    addBadgePlate(bodyGroup, 'SVJ V12', 0.46, 0.11, new THREE.Vector3(0, 0.37, 2.39), 0, '#0f172a', '#facc15', '#dc2626');
    addBadgePlate(bodyGroup, 'SVJ V12', 0.42, 0.1, new THREE.Vector3(0, 0.28, -2.53), Math.PI, '#0f172a', '#facc15', '#dc2626');

    // 6. Staggered 10 Y-spoke center-lock bronze alloy wheels (bottom rests strictly at y = 0!)
    addProWheelPair(rig, root, {
      xOffset: 0.94,
      yCenter: 0.34,
      zPos: -1.36,
      radius: 0.34,
      width: 0.28,
      steerable: true,
      spokeCount: 10,
      spokeStyle: 'y_spoke',
      rimColor: '#92794b',
      caliperColor: '#ef4444',
      centerLockColor: '#dc2626',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.96,
      yCenter: 0.37,
      zPos: 1.36,
      radius: 0.37,
      width: 0.36,
      steerable: false,
      spokeCount: 10,
      spokeStyle: 'y_spoke',
      rimColor: '#92794b',
      caliperColor: '#ef4444',
      centerLockColor: '#dc2626',
    });

    addDecalPlate(rig, bodyGroup, 1.5, 0.32, new THREE.Vector3(1.07, 0.56, 0.05), Math.PI / 2);
  },
};

export default objectPlugin;
