import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { addDecalPlate, mat, shadow } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addExhaustTip,
  addFlareArch,
  addProWheelPair,
  addWingMirror,
  buildProfileExtrude,
  getHoneycombTexture,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 3,
  id: 'pickup_raptor',
  name: 'F-150 Raptor R',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.14, y: 1.02, z: 2.76 },
  mass: 2700,
  maxSpeed: 36,
  soundClass: 'sedan',
  tags: ['pickup', 'ford', 'raptor', 'f150', 'baja', 'offroad', 'truk', 'utama', 'realistis'],
  description:
    'Pickup off-road widebody Baja dengan grille sarang lebah + 3 lampu amber ikonik, C-clamp LED, ban knobby 37-inci beadlock, bak terbuka & rak chase.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const raptorBlack = mat('#141920', 0.72, 0.22);
    const honeycombMat = mat('#181d24', 0.65, 0.35, { map: getHoneycombTexture() });
    const skidSteel = mat('#94a3b8', 0.36, 0.84);
    const bedLinerMat = mat('#111418', 0.94, 0.04);
    const chromeMat = mat('#cbd5e1', 0.22, 0.9);
    const shockBlue = mat('#0ea5e9', 0.28, 0.72);
    const cClampLed = mat('#f8fafc', 0.14, 0.08, {
      emissive: new THREE.Color('#fffbe6'),
      emissiveIntensity: 0.75,
    });
    const amberLed = mat('#f97316', 0.18, 0.08, {
      emissive: new THREE.Color('#fb923c'),
      emissiveIntensity: 1.25,
    });
    const tailLed = mat('#dc2626', 0.18, 0.08, {
      emissive: new THREE.Color('#ff1e1e'),
      emissiveIntensity: 0.72,
    });
    const revMat = mat('#f1f5f9', 0.2, 0.06, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });

    // 1. Widebody Crew-Cab Pickup Silhouette (long hood + tall spacious cab + separate open rear bed!)
    const cabProfile: ReadonlyArray<readonly [number, number]> = [
      [2.64, 0.52], // front grille edge
      [2.62, 1.28], // tall bold Raptor nose
      [2.5, 1.38], // hood front lip
      [1.15, 1.44], // muscular flat hood
      [0.64, 2.02], // sloped windshield
      [-0.78, 2.02], // full crew-cab roof
      [-0.86, 1.38], // rear vertical cab wall down to bed!
      [-0.86, 0.54], // cab rear floor
      [2.64, 0.52],
    ];
    const cabGeo = buildProfileExtrude(cabProfile, 2.08, 0.055, 0.045, 2);
    const cab = shadow(new THREE.Mesh(cabGeo, paintMat));
    bodyGroup.add(cab);

    // Steel chassis frame under cab & cargo bed
    const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.26, 5.15), raptorBlack));
    frame.position.set(0, 0.5, 0.0);
    bodyGroup.add(frame);

    // Open Pickup Cargo Bed with outer painted walls, ribbed black bedliner & tailgate
    const bedFloor = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.16, 1.88), bedLinerMat));
    bedFloor.position.set(0, 0.76, 1.8);
    bodyGroup.add(bedFloor);
    for (let r = -3; r <= 3; r++) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.035, 1.76), raptorBlack);
      rib.position.set(r * 0.24, 0.85, 1.8);
      bodyGroup.add(rib);
    }
    for (const s of [-1, 1]) {
      const wall = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.68, 1.92), paintMat));
      wall.position.set(s * 0.99, 1.06, 1.8);
      bodyGroup.add(wall);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.05, 1.94), raptorBlack);
      cap.position.set(s * 0.99, 1.42, 1.8);
      bodyGroup.add(cap);
    }
    const tailgate = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.68, 0.16), paintMat));
    tailgate.position.set(0, 1.06, 2.7);
    bodyGroup.add(tailgate);
    // Iconic wide black rear tailgate applique panel
    const tailPanel = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.06), raptorBlack);
    tailPanel.position.set(0, 1.14, 2.79);
    bodyGroup.add(tailPanel);

    // Wide Baja Chase Roll Bar + Spare Off-Road Tire strapped in the cargo bed!
    for (const s of [-1, 1]) {
      const mainHoop = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.68, 10), raptorBlack);
      mainHoop.position.set(s * 0.88, 1.72, 1.06);
      bodyGroup.add(mainHoop);

      const kicker = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.98, 10), raptorBlack);
      kicker.position.set(s * 0.88, 1.68, 1.48);
      kicker.rotation.x = 0.72;
      bodyGroup.add(kicker);
    }
    const chaseTop = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.09, 0.12), raptorBlack);
    chaseTop.position.set(0, 2.02, 1.06);
    bodyGroup.add(chaseTop);
    for (const lx of [-0.52, 0, 0.52]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.08), amberLed.clone());
      pod.position.set(lx, 2.09, 1.03);
      bodyGroup.add(pod);
      rig.lampBulbMeshes.push(pod);
    }

    // Angled Baja spare wheel inside cargo bed
    const spareTire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 18), bedLinerMat));
    spareTire.position.set(0, 1.12, 1.98);
    spareTire.rotation.x = -0.82;
    bodyGroup.add(spareTire);
    const spareRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.37, 12), raptorBlack);
    spareRim.position.copy(spareTire.position);
    spareRim.rotation.copy(spareTire.rotation);
    bodyGroup.add(spareRim);

    // 2. Muscular Widebody Flares, Knobby Wheel Wells, FOX Shock Accents & Tubular Side Steps
    for (const s of [-1, 1]) {
      addFlareArch(bodyGroup, s * 1.06, 0.47, -1.72, 0.53, 0.1, 0.22, raptorBlack, false);
      addFlareArch(bodyGroup, s * 1.06, 0.47, 1.72, 0.53, 0.1, 0.22, raptorBlack, false);

      // Dark wheel well backing + subtle blue FOX bypass shock absorber visible in front arch!
      for (const wz of [-1.72, 1.72]) {
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 16), bedLinerMat);
        well.rotation.z = Math.PI / 2;
        well.position.set(s * 0.9, 0.47, wz);
        bodyGroup.add(well);
      }
      const shock = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.44, 8), shockBlue);
      shock.position.set(s * 0.86, 0.72, -1.72);
      shock.rotation.z = s * -0.14;
      bodyGroup.add(shock);

      // Textured Raptor steel running board step
      const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 2.08), raptorBlack));
      step.position.set(s * 1.12, 0.44, -0.02);
      bodyGroup.add(step);

      // Side fender heat extractor vent
      const fVent = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.26, 0.22), raptorBlack);
      fVent.position.set(s * 1.09, 1.24, -1.04);
      bodyGroup.add(fVent);
    }

    // Power-dome vented hood bulge
    const hoodScoop = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.08, 1.05), paintMat));
    hoodScoop.position.set(0, 1.44, -1.84);
    bodyGroup.add(hoodScoop);
    const hoodVent = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.04, 0.36), raptorBlack);
    hoodVent.position.set(0, 1.48, -1.72);
    bodyGroup.add(hoodVent);

    // 3. Crew-Cab Windows (clear of bevels!)
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.62), glassMat);
    wind.position.set(0, 1.73, -0.99);
    wind.rotation.x = Math.PI + 0.68;
    bodyGroup.add(wind);

    for (const s of [-1, 1]) {
      const fWin = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.5), glassMat);
      fWin.position.set(s * 1.09, 1.7, -0.25);
      fWin.rotation.y = s * (Math.PI / 2);
      bodyGroup.add(fWin);
      const rWin = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.5), glassMat);
      rWin.position.set(s * 1.09, 1.7, 0.5);
      rWin.rotation.y = s * (Math.PI / 2);
      bodyGroup.add(rWin);
    }
    const rearWin = new THREE.Mesh(new THREE.PlaneGeometry(1.74, 0.48), glassMat);
    rearWin.position.set(0, 1.7, 0.94);
    bodyGroup.add(rearWin);

    // 4. Iconic Black Honeycomb Raptor Grille + 3 Amber Marker LEDs + C-Clamp Headlights + Baja Skid Bumper!
    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.44, 0.12), honeycombMat);
    grille.position.set(0, 1.06, -2.72);
    bodyGroup.add(grille);

    const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.11, 0.08), raptorBlack);
    grilleBar.position.set(0, 1.06, -2.77);
    bodyGroup.add(grilleBar);

    // Signature 3 iconic Ford Raptor amber grille marker lights!!
    for (const ax of [-0.34, 0, 0.34]) {
      const mk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.07), amberLed.clone());
      mk.position.set(ax, 1.24, -2.78);
      bodyGroup.add(mk);
      rig.lampBulbMeshes.push(mk);
    }

    // Iconic C-Clamp LED Headlights framing the grille
    for (const s of [-1, 1]) {
      const hlTop = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.07), cClampLed.clone());
      hlTop.position.set(s * 0.9, 1.22, -2.75);
      bodyGroup.add(hlTop);
      const hlBot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.058, 0.07), cClampLed.clone());
      hlBot.position.set(s * 0.9, 0.9, -2.75);
      bodyGroup.add(hlBot);
      const hlOut = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.36, 0.07), cClampLed.clone());
      hlOut.position.set(s * 1.02, 1.06, -2.75);
      bodyGroup.add(hlOut);
      rig.headlightMeshes.push(hlTop, hlBot, hlOut);

      // Amber fender flare side marker
      const sigF = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.14), amberLed.clone());
      sigF.position.set(s * 1.15, 0.98, -2.14);
      bodyGroup.add(sigF);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigF);
    }

    // Heavy-duty steel Baja bumper + brushed aluminum front skid plate + dual fog cubes
    const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.26, 0.28, 0.3), raptorBlack));
    fBumper.position.set(0, 0.68, -2.68);
    bodyGroup.add(fBumper);
    const fSkid = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.26, 0.42), skidSteel));
    fSkid.position.set(0, 0.49, -2.66);
    fSkid.rotation.x = 0.38;
    bodyGroup.add(fSkid);
    for (const s of [-1, 1]) {
      const fog = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.06), cClampLed.clone());
      fog.position.set(s * 0.8, 0.68, -2.84);
      bodyGroup.add(fog);
      rig.headlightMeshes.push(fog);
    }

    // 5. Rear Bumper, Dual Wide Exhaust Tips & Red C-Clamp Taillights
    const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.24, 0.26, 0.26), raptorBlack));
    rBumper.position.set(0, 0.64, 2.74);
    bodyGroup.add(rBumper);
    addExhaustTip(bodyGroup, -0.56, 0.56, 2.86, 0.075, 0.16, chromeMat);
    addExhaustTip(bodyGroup, 0.56, 0.56, 2.86, 0.075, 0.16, chromeMat);

    for (const s of [-1, 1]) {
      const tlOut = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.06), tailLed.clone());
      tlOut.position.set(s * 1.0, 1.08, 2.79);
      bodyGroup.add(tlOut);
      const tlTop = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), tailLed.clone());
      tlTop.position.set(s * 0.92, 1.22, 2.79);
      bodyGroup.add(tlTop);
      const tlBot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.06, 0.06), tailLed.clone());
      tlBot.position.set(s * 0.92, 0.94, 2.79);
      bodyGroup.add(tlBot);
      rig.taillightMeshes.push(tlOut, tlTop, tlBot);

      const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.06), amberLed.clone());
      sigR.position.set(s * 0.92, 0.84, 2.79);
      bodyGroup.add(sigR);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);

      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), revMat.clone());
      rev.position.set(s * 0.84, 1.08, 2.79);
      bodyGroup.add(rev);
      if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
      rig.reverseLightMeshes.push(rev);
    }

    // Wide tow mirrors & RAPTOR plates
    addWingMirror(bodyGroup, 1.06, 1.48, -0.64, raptorBlack, raptorBlack, 1.25);
    addBadgePlate(bodyGroup, 'RAPTOR R', 0.5, 0.11, new THREE.Vector3(0, 0.68, -2.84), Math.PI, '#0f172a', '#f97316', '#dc2626');
    addBadgePlate(bodyGroup, 'RAPTOR R', 0.5, 0.11, new THREE.Vector3(0, 0.64, 2.88), 0, '#0f172a', '#f97316', '#dc2626');

    // 6. Massive 37-inch knobby all-terrain tires on 6-spoke beadlock wheels (bottom strictly at y = 0!)
    addProWheelPair(rig, root, {
      xOffset: 1.02,
      yCenter: 0.47,
      zPos: -1.72,
      radius: 0.47,
      width: 0.36,
      steerable: true,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#1f2630',
      caliperColor: '#f97316',
      knobby: true,
      centerLockColor: '#dc2626',
    });
    addProWheelPair(rig, root, {
      xOffset: 1.02,
      yCenter: 0.47,
      zPos: 1.72,
      radius: 0.47,
      width: 0.36,
      steerable: false,
      spokeCount: 6,
      spokeStyle: 'beadlock',
      rimColor: '#1f2630',
      caliperColor: '#f97316',
      knobby: true,
      centerLockColor: '#dc2626',
    });

    addDecalPlate(rig, bodyGroup, 1.9, 0.42, new THREE.Vector3(1.11, 1.02, -0.05), Math.PI / 2);
  },
};

export default objectPlugin;
