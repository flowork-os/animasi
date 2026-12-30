import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { buildProfileExtrude } from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 9,
  id: 'helicopter',
  name: 'Helikopter',
  category: 'pesawat',
  interaction: 'aircraft',
  defaultColor: '#f59e0b',
  defaultScale: 1,
  halfExtents: { x: 2.2, y: 1.55, z: 3.4 },
  mass: 1800,
  maxSpeed: 32,
  soundClass: 'heli',
  tags: ['heli', 'hover', 'terbang'],
  description: 'Helikopter utilitas modern bergaya H145 dengan bodi aerodinamis, turbin ganda, rotor utama 4 bilah, dan ekor Fenestron.',
  build3D({ rig, bodyGroup, paintMat, darkSteel, trimMat }) {
    const darkGlass = mat('#091321', 0.06, 0.42, { transparent: true, opacity: 0.88 });
    const chromeMat = mat('#cbd5e1', 0.2, 0.88);
    const accentMat = mat('#1e293b', 0.42, 0.55);

    // Sculpted teardrop utility helicopter fuselage (+shapeX -> -worldZ front)
    const podProfile: ReadonlyArray<readonly [number, number]> = [
      [-1.08, 0.92],
      [-0.86, 1.98],
      [0.45, 2.06],
      [1.36, 1.84],
      [2.16, 1.18],
      [2.2, 0.72],
      [1.46, 0.58],
      [-0.78, 0.62],
    ];
    const pod = shadow(new THREE.Mesh(buildProfileExtrude(podProfile, 1.72, 0.14, 0.07, 4), paintMat));
    bodyGroup.add(pod);

    // Swept panoramic front cockpit canopy glass
    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.78, 0.08), darkGlass);
    wind.position.set(0, 1.54, -1.78);
    wind.rotation.x = 0.78;
    bodyGroup.add(wind);

    for (const s of [-1, 1]) {
      // Side crew door frame + crisp recessed dual windows
      const sideFrame = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.72, 1.66), accentMat);
      sideFrame.position.set(s * 0.86, 1.48, -0.44);
      bodyGroup.add(sideFrame);
      const sideWinF = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.56, 0.68), darkGlass);
      sideWinF.position.set(s * 0.868, 1.48, -0.84);
      bodyGroup.add(sideWinF);
      const sideWinR = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.56, 0.72), darkGlass);
      sideWinR.position.set(s * 0.868, 1.48, -0.02);
      bodyGroup.add(sideWinR);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.16), chromeMat);
      handle.position.set(s * 0.895, 1.0, -0.05);
      bodyGroup.add(handle);

      // Twin top turbine engine nacelles & dark exhaust ports
      const nacelle = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.75, 12), accentMat));
      nacelle.rotation.x = Math.PI / 2;
      nacelle.position.set(s * 0.38, 2.12, -0.08);
      bodyGroup.add(nacelle);
      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.42, 10), darkSteel);
      exhaust.rotation.x = Math.PI / 2 - 0.18;
      exhaust.position.set(s * 0.38, 2.14, 0.92);
      bodyGroup.add(exhaust);

      // Curved tubular landing skids bolted solidly to the lower fuselage belly
      const skid = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 3.4, 10), accentMat));
      skid.rotation.x = Math.PI / 2;
      skid.position.set(s * 0.94, 0.1, -0.32);
      bodyGroup.add(skid);

      // Seamless elbow joint + upturned front ski toe tip (exact vector from elbow forward & up)
      const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), accentMat);
      elbow.position.set(s * 0.94, 0.1, -2.02);
      bodyGroup.add(elbow);
      const toeTip = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.062, Math.hypot(0.2, 0.34), 8), accentMat));
      toeTip.rotation.x = -Math.atan2(0.34, 0.2);
      toeTip.position.set(s * 0.94, 0.2, -2.19);
      bodyGroup.add(toeTip);

      // Rear cap
      const rearCap = new THREE.Mesh(new THREE.SphereGeometry(0.062, 8, 8), accentMat);
      rearCap.position.set(s * 0.94, 0.1, 1.38);
      bodyGroup.add(rearCap);

      // Exact angled support legs connecting belly (x = s*0.58, y = 0.64) to skid (x = s*0.94, y = 0.10)
      for (const lz of [-1.18, 0.38]) {
        const dx = 0.36;
        const dy = 0.54;
        const legLen = Math.hypot(dx, dy) + 0.04;
        const leg = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.052, legLen, 8), accentMat));
        leg.position.set(s * 0.76, 0.37, lz);
        leg.rotation.z = s * Math.atan2(dx, dy);
        bodyGroup.add(leg);

        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.1, 8), accentMat);
        collar.rotation.x = Math.PI / 2;
        collar.position.set(s * 0.94, 0.1, lz);
        bodyGroup.add(collar);
      }

      // Nav strobes on skid toes
      const nav = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 8, 8),
        mat(s < 0 ? '#ef4444' : '#22c55e', 0.2, 0.1, {
          emissive: new THREE.Color(s < 0 ? '#ef4444' : '#22c55e'),
          emissiveIntensity: 1.5,
        }),
      );
      nav.position.set(s * 0.96, 0.88, -0.45);
      bodyGroup.add(nav);
    }

    // Tapered tail boom + horizontal stabilizer winglets + swept vertical fin
    const boom = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.3, 3.45, 12), paintMat));
    boom.rotation.x = Math.PI / 2;
    boom.position.set(0, 1.54, 2.38);
    bodyGroup.add(boom);

    const hStab = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.07, 0.42), accentMat));
    hStab.position.set(0, 1.56, 3.15);
    bodyGroup.add(hStab);
    for (const s of [-0.88, 0.88]) {
      const winglet = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.38, 0.36), paintMat);
      winglet.position.set(s, 1.58, 3.18);
      bodyGroup.add(winglet);
    }

    const finProfile: ReadonlyArray<readonly [number, number]> = [
      [-4.12, 1.32],
      [-3.95, 2.52],
      [-3.52, 2.52],
      [-3.12, 1.38],
    ];
    const fin = shadow(new THREE.Mesh(buildProfileExtrude(finProfile, 0.16, 0.03, 0.03, 2), accentMat));
    bodyGroup.add(fin);

    // Searchlight under nose
    const search = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.1, 0.16, 10),
      mat('#fffbeb', 0.15, 0.2, { emissive: new THREE.Color('#fef08a'), emissiveIntensity: 1.0 }),
    );
    search.rotation.x = Math.PI / 2 + 0.25;
    search.position.set(0, 0.72, -2.06);
    bodyGroup.add(search);
    rig.headlightMeshes.push(search);

    // Tail warning beacon
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 8, 8),
      mat('#ef4444', 0.2, 0.1, { emissive: new THREE.Color('#ef4444'), emissiveIntensity: 1.4 }),
    );
    beacon.position.set(0, 2.6, 3.85);
    bodyGroup.add(beacon);

    // Articulated 4-blade main rotor hub + swashplate (rig.propellers[0])
    const mast = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.48, 10), chromeMat));
    mast.position.set(0, 2.34, -0.35);
    bodyGroup.add(mast);

    const mainRotor = new THREE.Group();
    mainRotor.position.set(0, 2.58, -0.35);
    mainRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.12, 12), accentMat));
    for (let b = 0; b < 4; b++) {
      const a = (b / 4) * Math.PI * 2;
      const blade = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.04, 0.2), accentMat);
      blade.position.set(Math.cos(a) * 1.65, 0, Math.sin(a) * 1.65);
      blade.rotation.y = -a;
      const tip = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.045, 0.21), mat('#facc15', 0.35, 0.1));
      tip.position.set(Math.cos(a) * 3.12, 0, Math.sin(a) * 3.12);
      tip.rotation.y = -a;
      mainRotor.add(blade, tip);
    }
    bodyGroup.add(mainRotor);
    rig.propellers.push(mainRotor);

    // 4-blade Fenestron-style tail rotor (rig.propellers[1])
    const tailRotor = new THREE.Group();
    tailRotor.position.set(0.16, 1.88, 3.86);
    tailRotor.add(new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.12, 8), accentMat).rotateZ(Math.PI / 2));
    const tb1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.12, 0.1), trimMat);
    const tb2 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.1, 1.12), trimMat);
    tailRotor.add(tb1, tb2);
    bodyGroup.add(tailRotor);
    rig.propellers.push(tailRotor);
  },
};

export default objectPlugin;
