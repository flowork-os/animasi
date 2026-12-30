import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildCenteredExtrude, getConcreteTexture, getHazardChevronTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 26,
  id: 'bridge',
  name: 'Jembatan',
  category: 'dekorasi',
  interaction: 'surface',
  defaultColor: '#94a3b8',
  defaultScale: 1,
  halfExtents: { x: 3.2, y: 1.2, z: 7 },
  mass: 20000,
  maxSpeed: 0,
  tags: ['jembatan', 'permukaan'],
  description: 'Jembatan rangka baja dengan tanjakan landai sesuai fisika, pagar truss, dan lampu penanda.',
  build3D({ rig, bodyGroup, paintMat, darkSteel }) {
    // Profile matches sampleSurfaceHeight in src/sim/physics.ts exactly:
    // hz = 7.0, rampLen = max(1.5, hz * 0.35) = 2.45, deck top height = 1.2
    const concreteTex = getConcreteTexture('#cbd5e1', 2, 1);
    const concreteMat = mat('#cbd5e1', 0.88, 0.04, { map: concreteTex });
    paintMat.map = concreteTex;
    paintMat.roughness = 0.85;
    paintMat.metalness = 0.08;
    paintMat.needsUpdate = true;

    const asphaltMat = mat('#333a44', 0.94, 0.02);
    const stripeMat = mat('#fbbf24', 0.65, 0.02);
    const hazardMat = mat('#ffffff', 0.55, 0.08, { map: getHazardChevronTexture('#facc15', '#111827', 1) });
    const steelBlue = mat('#334155', 0.42, 0.72);

    const hz = 7.0;
    const flatHz = 4.55; // 7.0 - 2.45
    const deckH = 1.2;

    // Main sloped-end extruded concrete deck
    const deckProfile: Array<[number, number]> = [
      [-hz, 0.0],
      [hz, 0.0],
      [flatHz, deckH],
      [-flatHz, deckH],
    ];
    const deckGeo = buildCenteredExtrude(deckProfile, 6.32, 0.02, 0.02, 1);
    deckGeo.rotateY(Math.PI / 2); // Align profile length along Z, width along X
    const deckMesh = shadow(new THREE.Mesh(deckGeo, paintMat), true, true);
    bodyGroup.add(deckMesh);

    // Asphalt road overlay on flat center + sloped approach ramps
    const flatRoad = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.03, flatHz * 2), asphaltMat), false, true);
    flatRoad.position.y = deckH + 0.016;
    bodyGroup.add(flatRoad);

    const rampLen = Math.hypot(hz - flatHz, deckH);
    const rampAngle = Math.atan2(deckH, hz - flatHz);
    for (const s of [-1, 1]) {
      const roadSlope = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.15, 0.03, rampLen), asphaltMat), false, true);
      roadSlope.position.set(0, deckH / 2 + 0.016, s * (flatHz + (hz - flatHz) / 2));
      roadSlope.rotation.x = s * rampAngle;
      bodyGroup.add(roadSlope);

      // Steel expansion joint plate where ramp meets flat deck
      const joint = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.04, 0.16), darkSteel);
      joint.position.set(0, deckH + 0.015, s * flatHz);
      bodyGroup.add(joint);
    }

    // Center dashed yellow road markings on flat deck
    for (let z = -3.6; z <= 3.6; z += 1.8) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.036, 0.92), stripeMat);
      dash.position.set(0, deckH + 0.022, z);
      bodyGroup.add(dash);
    }

    // Concrete piers underneath deck
    for (const sz of [-3.6, 3.6]) {
      const pier = shadow(new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.85, 0.68), concreteMat), true, true);
      pier.position.set(0, 0.425, sz);
      bodyGroup.add(pier);
      const footing = shadow(new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.24, 0.96), mat('#64748b', 0.92, 0.04)), true, true);
      footing.position.set(0, 0.12, sz);
      bodyGroup.add(footing);
    }

    // Side concrete curbs + structural steel Warren truss railings
    for (const sx of [-2.96, 2.96]) {
      const curb = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.22, flatHz * 2), concreteMat), true, true);
      curb.position.set(sx, deckH + 0.11, 0);
      bodyGroup.add(curb);

      // Top & bottom truss chord beams
      const topChord = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, flatHz * 2), steelBlue));
      topChord.position.set(sx, deckH + 1.18, 0);
      bodyGroup.add(topChord);
      const midRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.08, flatHz * 2), darkSteel);
      midRail.position.set(sx, deckH + 0.68, 0);
      bodyGroup.add(midRail);

      // Vertical truss posts + diagonal cross braces
      const postZs = [-4.5, -2.25, 0, 2.25, 4.5];
      for (let i = 0; i < postZs.length; i++) {
        const pz = postZs[i];
        const post = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.12, 0.18), steelBlue));
        post.position.set(sx, deckH + 0.66, pz);
        bodyGroup.add(post);

        if (i < postZs.length - 1) {
          const zMid = (pz + postZs[i + 1]) / 2;
          const diagLen = Math.hypot(2.25, 0.96);
          const diagAng = Math.atan2(0.96, 2.25);
          const diag = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, diagLen), steelBlue);
          diag.position.set(sx, deckH + 0.68, zMid);
          diag.rotation.x = (i % 2 === 0 ? 1 : -1) * diagAng;
          bodyGroup.add(diag);
        }
      }

      // Sloped entry/exit side guardrails with hazard end-panels
      for (const s of [-1, 1]) {
        const slopeRail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, rampLen), steelBlue));
        slopeRail.position.set(sx, deckH / 2 + 0.85, s * (flatHz + (hz - flatHz) / 2));
        slopeRail.rotation.x = s * rampAngle;
        bodyGroup.add(slopeRail);

        // End bollard cap with hazard reflector & glowing amber beacon
        const bollard = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.92, 0.32), hazardMat));
        bollard.position.set(sx, 0.46, s * (hz - 0.18));
        bodyGroup.add(bollard);

        const beacon = new THREE.Mesh(
          new THREE.BoxGeometry(0.24, 0.12, 0.24),
          mat('#fef08a', 0.2, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.5 }),
        );
        beacon.position.set(sx, 0.96, s * (hz - 0.18));
        bodyGroup.add(beacon);
        rig.lampBulbMeshes.push(beacon);
      }
    }
  },
};

export default objectPlugin;
