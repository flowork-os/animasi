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
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 2,
  id: 'suv_g63',
  name: 'G-Class 63 AMG',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#1e293b',
  defaultScale: 1,
  halfExtents: { x: 1.09, y: 0.99, z: 2.45 },
  mass: 2560,
  maxSpeed: 34,
  soundClass: 'sedan',
  tags: ['suv', 'mercedes', 'gwagon', 'g63', 'amg', '4x4', 'utama', 'realistis'],
  description:
    'SUV ikonik kotak mewah dengan lampu depan bulat halo, grille Panamericana krom, sein sudut kap mesin, knalpot samping, dan ban serep pintu belakang.',
  build3D({ rig, root, bodyGroup, paintMat, glassMat }) {
    const obsidianTrim = mat('#11161d', 0.55, 0.28);
    const chromeMat = mat('#e2e8f0', 0.16, 0.96);
    const brushSteel = mat('#94a3b8', 0.34, 0.85);
    const haloMat = mat('#f8fafc', 0.12, 0.08, {
      emissive: new THREE.Color('#fffbe6'),
      emissiveIntensity: 0.72,
    });
    const tailMat = mat('#dc2626', 0.2, 0.08, {
      emissive: new THREE.Color('#ff1f1f'),
      emissiveIntensity: 0.65,
    });
    const amberMat = mat('#f59e0b', 0.22, 0.05, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0.15,
    });
    const revMat = mat('#f1f5f9', 0.2, 0.06, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });

    // 1. Iconic Upright Boxy G-Wagen Body Silhouette (long flat hood + near-vertical windshield + boxy cabin!)
    const bodyProfile: ReadonlyArray<readonly [number, number]> = [
      [2.22, 0.44], // front bumper top seam
      [2.2, 1.18], // upright front nose
      [2.12, 1.24], // rounded hood lip
      [0.86, 1.26], // long flat G-Class hood
      [0.54, 1.94], // iconic nearly upright windshield!
      [-2.14, 1.94], // dead-flat iconic roof
      [-2.2, 1.88], // crisp rear roof corner
      [-2.24, 0.44], // vertical rear tailgate
      [2.22, 0.44],
    ];
    const bodyGeo = buildProfileExtrude(bodyProfile, 1.94, 0.055, 0.04, 2);
    const body = shadow(new THREE.Mesh(bodyGeo, paintMat));
    bodyGroup.add(body);

    // Lower body sill / chassis rail & protective rub strip running full length
    const chassis = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.28, 4.2), obsidianTrim));
    chassis.position.set(0, 0.42, 0);
    bodyGroup.add(chassis);

    for (const s of [-1, 1]) {
      // Iconic black mid-body protective rub strip
      const rub = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.075, 4.28), obsidianTrim);
      rub.position.set(s * 0.985, 1.04, 0.0);
      bodyGroup.add(rub);

      // Squared-off iconic G63 flared wheel arches!
      addFlareArch(bodyGroup, s * 0.99, 0.42, -1.44, 0.47, 0.09, 0.2, paintMat, true);
      addFlareArch(bodyGroup, s * 0.99, 0.42, 1.44, 0.47, 0.09, 0.2, paintMat, true);

      // Dark wheel well backing
      for (const wz of [-1.44, 1.44]) {
        const well = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.34, 16), obsidianTrim);
        well.rotation.z = Math.PI / 2;
        well.position.set(s * 0.84, 0.42, wz);
        bodyGroup.add(well);
      }

      // Stainless running board side step
      const step = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.065, 1.92), brushSteel));
      step.position.set(s * 1.01, 0.38, 0);
      bodyGroup.add(step);

      // Signature AMG SIDE-EXIT twin chrome exhaust tips right ahead of rear wheels!
      addExhaustTip(bodyGroup, s * 1.06, 0.34, 0.72, 0.048, 0.16, chromeMat, s * Math.PI * 0.42);
      addExhaustTip(bodyGroup, s * 1.06, 0.34, 0.85, 0.048, 0.16, chromeMat, s * Math.PI * 0.42);

      // Protruding boxy exterior door hinges & classic pull handles (authentic G-Class detail!)
      for (const hz of [-0.7, 0.32]) {
        for (const hy of [0.88, 1.2]) {
          const hinge = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.09), obsidianTrim);
          hinge.position.set(s * 0.985, hy, hz);
          bodyGroup.add(hinge);
        }
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.055, 0.18), chromeMat);
        handle.position.set(s * 0.99, 1.16, hz + 0.62);
        bodyGroup.add(handle);
      }

      // Iconic hood-top protruding front turn signal pods!!
      const podBase = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.24), obsidianTrim));
      podBase.position.set(s * 0.78, 1.3, -1.86);
      bodyGroup.add(podBase);
      const podLens = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.055, 0.08), amberMat.clone());
      podLens.position.set(s * 0.78, 1.32, -1.96);
      bodyGroup.add(podLens);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(podLens);
    }

    // 2. Crisp Windows (flat windshield + 3 side panes per side + rear glass, clear of bevels)
    const wind = new THREE.Mesh(new THREE.PlaneGeometry(1.76, 0.6), glassMat);
    wind.position.set(0, 1.59, -0.78);
    wind.rotation.x = Math.PI + 0.42;
    bodyGroup.add(wind);
    // Windshield frame & twin wiper blades
    for (const wx of [-0.42, 0.32]) {
      const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.035), obsidianTrim);
      wiper.position.set(wx, 1.35, -0.89);
      wiper.rotation.z = 0.06;
      bodyGroup.add(wiper);
    }

    for (const s of [-1, 1]) {
      // Three iconic boxy side windows with thick A/B/C/D pillars
      const winSpecs = [
        { z: -0.22, len: 0.86 },
        { z: 0.76, len: 0.82 },
        { z: 1.66, len: 0.74 },
      ];
      for (const w of winSpecs) {
        const pane = new THREE.Mesh(new THREE.PlaneGeometry(w.len, 0.56), glassMat);
        pane.position.set(s * 0.99, 1.58, w.z);
        pane.rotation.y = s * (Math.PI / 2);
        bodyGroup.add(pane);
      }
    }
    const rearGlass = new THREE.Mesh(new THREE.PlaneGeometry(1.58, 0.56), glassMat);
    rearGlass.position.set(0, 1.58, 2.31);
    bodyGroup.add(rearGlass);

    // 3. Signature Panamericana Front Grille + Round Halo LED Headlights + Heavy Bullbar Bumper!
    const grilleHousing = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.42, 0.1), obsidianTrim);
    grilleHousing.position.set(0, 0.96, -2.28);
    bodyGroup.add(grilleHousing);
    // Vertical chrome Panamericana slats
    for (let i = -5; i <= 5; i++) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.38, 0.045), chromeMat);
      slat.position.set(i * 0.082, 0.96, -2.33);
      bodyGroup.add(slat);
    }
    // Center chrome star emblem ring
    const starRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 8, 18), chromeMat);
    starRing.position.set(0, 0.96, -2.355);
    bodyGroup.add(starRing);
    for (let k = 0; k < 3; k++) {
      const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.1, 0.02), chromeMat);
      const a = (k * Math.PI * 2) / 3;
      spoke.position.set(Math.sin(a) * 0.048, 0.96 + Math.cos(a) * 0.048, -2.355);
      spoke.rotation.z = -a;
      bodyGroup.add(spoke);
    }

    // Round G-Class Halo LED Headlights inside squared black bezels
    for (const s of [-1, 1]) {
      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.1), obsidianTrim);
      bezel.position.set(s * 0.72, 0.96, -2.28);
      bodyGroup.add(bezel);

      const halo = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.024, 10, 20), haloMat.clone());
      halo.position.set(s * 0.72, 0.96, -2.335);
      bodyGroup.add(halo);

      const core = new THREE.Mesh(new THREE.CircleGeometry(0.095, 16), haloMat.clone());
      core.position.set(s * 0.72, 0.96, -2.33);
      core.rotation.y = Math.PI;
      bodyGroup.add(core);
      rig.headlightMeshes.push(halo, core);
    }

    // Chunky AMG Front Bumper with triple intakes & brushed skid plate
    const fBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.34, 0.28), obsidianTrim));
    fBumper.position.set(0, 0.56, -2.24);
    bodyGroup.add(fBumper);
    const skid = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.18, 0.26), brushSteel);
    skid.position.set(0, 0.42, -2.28);
    skid.rotation.x = 0.22;
    bodyGroup.add(skid);

    // Chrome tubular front brush bar (iconic G63 bullbar!)
    const barGeo = new THREE.CylinderGeometry(0.032, 0.032, 1.08, 10);
    barGeo.rotateZ(Math.PI / 2);
    const topBar = new THREE.Mesh(barGeo, chromeMat);
    topBar.position.set(0, 1.08, -2.38);
    bodyGroup.add(topBar);
    const midBar = new THREE.Mesh(barGeo, chromeMat);
    midBar.position.set(0, 0.76, -2.4);
    bodyGroup.add(midBar);
    for (const s of [-1, 1]) {
      const upright = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.56, 10), chromeMat);
      upright.position.set(s * 0.48, 0.84, -2.38);
      bodyGroup.add(upright);
    }

    // 4. Roof Expedition Rack + Slim LED Lightbar
    for (const s of [-1, 1]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 2.5), obsidianTrim);
      rail.position.set(s * 0.74, 2.01, 0.42);
      bodyGroup.add(rail);
    }
    for (const rz of [-0.62, 0.32, 1.32]) {
      const cross = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.045, 0.07), obsidianTrim);
      cross.position.set(0, 2.03, rz);
      bodyGroup.add(cross);
    }
    const roofLed = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.065, 0.08), haloMat.clone());
    roofLed.position.set(0, 2.01, -0.78);
    bodyGroup.add(roofLed);
    rig.headlightMeshes.push(roofLed);

    // 5. Rear Tailgate: Iconic Full-Size Hard Spare Wheel Cover + Chrome Ring + Vertical Taillights!
    const rBumper = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 0.24), obsidianTrim));
    rBumper.position.set(0, 0.52, 2.25);
    bodyGroup.add(rBumper);

    const spareWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.28, 22), paintMat));
    spareWrap.rotation.x = Math.PI / 2;
    spareWrap.position.set(0, 1.18, 2.38);
    bodyGroup.add(spareWrap);

    const spareRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.032, 10, 24), chromeMat);
    spareRing.position.set(0, 1.18, 2.5);
    bodyGroup.add(spareRing);

    const rearEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 16), chromeMat);
    rearEmblem.position.set(0, 1.18, 2.53);
    bodyGroup.add(rearEmblem);

    for (const s of [-1, 1]) {
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), tailMat.clone());
      tl.position.set(s * 0.78, 0.8, 2.27);
      bodyGroup.add(tl);
      rig.taillightMeshes.push(tl);

      const sigR = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.06), amberMat.clone());
      sigR.position.set(s * 0.86, 0.68, 2.27);
      bodyGroup.add(sigR);
      (s < 0 ? rig.leftSignalMeshes : rig.rightSignalMeshes).push(sigR);

      const rev = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, 0.06), revMat.clone());
      rev.position.set(s * 0.62, 0.68, 2.27);
      bodyGroup.add(rev);
      if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
      rig.reverseLightMeshes.push(rev);
    }

    // Boxy side wing mirrors & AMG plates
    addWingMirror(bodyGroup, 0.96, 1.38, -0.58, paintMat, obsidianTrim, 1.18);
    addBadgePlate(bodyGroup, 'G63 AMG', 0.48, 0.11, new THREE.Vector3(0, 0.56, -2.39), Math.PI, '#f8fafc', '#0f172a', '#111827');
    addBadgePlate(bodyGroup, 'G63 AMG', 0.48, 0.11, new THREE.Vector3(0, 0.54, 2.38), 0, '#f8fafc', '#0f172a', '#111827');

    // 6. 20-inch twin-spoke AMG wheels with bright red brake calipers (bottom rests strictly at y = 0!)
    addProWheelPair(rig, root, {
      xOffset: 0.96,
      yCenter: 0.42,
      zPos: -1.44,
      radius: 0.42,
      width: 0.3,
      steerable: true,
      spokeCount: 10,
      spokeStyle: 'twin_spoke',
      rimColor: '#272f3b',
      caliperColor: '#dc2626',
      centerLockColor: '#94a3b8',
    });
    addProWheelPair(rig, root, {
      xOffset: 0.96,
      yCenter: 0.42,
      zPos: 1.44,
      radius: 0.42,
      width: 0.3,
      steerable: false,
      spokeCount: 10,
      spokeStyle: 'twin_spoke',
      rimColor: '#272f3b',
      caliperColor: '#dc2626',
      centerLockColor: '#94a3b8',
    });

    addDecalPlate(rig, bodyGroup, 1.85, 0.4, new THREE.Vector3(1.01, 0.94, 0.2), Math.PI / 2);
  },
};

export default objectPlugin;
