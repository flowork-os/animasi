import * as THREE from 'three';
import type { ObjectPlugin } from './types.ts';
import {
  mat,
  shadow,
  addVehicleLights,
  addDecalPlate,
} from './shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 13,
  id: 'monster_truck',
  name: 'Truk Monster',
  category: 'kendaraan',
  interaction: 'vehicle',
  defaultColor: '#dc2626',
  defaultScale: 1,
  halfExtents: { x: 1.56, y: 1.62, z: 2.52 },
  mass: 5200,
  maxSpeed: 34,
  soundClass: 'truck',
  tags: ['monster', 'truk', 'roda', 'besar', 'tempur'],
  description: 'Truk monster beroda raksasa dengan suspensi tinggi, knalpot kembar, dan Hentak Monster (E).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, glassMat }) {
    const tireMat = mat('#111827', 0.92, 0.08);
    const chromeMat = mat('#cbd5e1', 0.18, 0.9);
    const flameStripeMat = new THREE.MeshStandardMaterial({
      color: '#facc15',
      emissive: '#f59e0b',
      emissiveIntensity: 0.55,
      roughness: 0.3,
      metalness: 0.3,
    });
    const floodMat = new THREE.MeshStandardMaterial({
      color: '#fef08a',
      emissive: '#fde047',
      emissiveIntensity: 1.4,
      roughness: 0.2,
    });

    // High-clearance steel ladder frame
    const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.42, 4.1), darkSteel));
    frame.position.set(0, 1.05, 0);
    bodyGroup.add(frame);

    // Tall suspension coils & shocks connecting frame to massive wheels
    ([-1.18, 1.18] as const).forEach((sx) => {
      ([-1.46, 1.46] as const).forEach((sz) => {
        const shock = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.72, 8), flameStripeMat));
        shock.position.set(sx * 0.76, 0.88, sz);
        bodyGroup.add(shock);

        // Giant Monster Wheel
        const wPivot = new THREE.Group();
        wPivot.position.set(sx, 0.72, sz);
        const tire = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.62, 16), tireMat));
        tire.rotation.z = Math.PI / 2;
        wPivot.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.66, 10), chromeMat);
        rim.rotation.z = Math.PI / 2;
        wPivot.add(rim);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.7, 8), paintMat);
        cap.rotation.z = Math.PI / 2;
        wPivot.add(cap);
        // Deep knobby tread bars so wheel spin pops clearly on camera
        for (let i = 0; i < 8; i++) {
          const ang = (i / 8) * Math.PI * 2;
          const tread = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.09, 0.14), tireMat);
          tread.position.set(0, Math.sin(ang) * 0.73, Math.cos(ang) * 0.73);
          tread.rotation.x = -ang;
          wPivot.add(tread);
        }
        root.add(wPivot);
        rig.wheels.push(wPivot);
        if (sz < 0) rig.frontSteerPivots.push(wPivot);
      });
    });

    // Lifted pickup body + racing stripe
    const body = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.82, 4.42), paintMat));
    body.position.set(0, 1.56, 0.02);
    bodyGroup.add(body);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.18, 4.44), flameStripeMat);
    stripe.position.set(0, 1.48, 0.02);
    bodyGroup.add(stripe);

    // Supercharged hood blower scoop
    const scoop = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.38, 0.92), chromeMat));
    scoop.position.set(0, 2.08, -1.25);
    bodyGroup.add(scoop);

    // Heavy front ramming bullbar
    const bullbar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.54, 0.24), chromeMat));
    bullbar.position.set(0, 1.44, -2.28);
    bodyGroup.add(bullbar);

    // Cab & windows
    const cab = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.86, 1.85), paintMat));
    cab.position.set(0, 2.38, -0.05);
    bodyGroup.add(cab);

    const win = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.58, 1.48), glassMat);
    win.position.set(0, 2.38, -0.08);
    bodyGroup.add(win);

    // Rear roll cage & twin vertical exhaust stacks
    ([-0.82, 0.82] as const).forEach((cx) => {
      const pipe = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 1.38, 8), chromeMat));
      pipe.position.set(cx, 2.48, 1.15);
      bodyGroup.add(pipe);

      const bar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.55, 8), chromeMat));
      bar.rotation.x = 0.68;
      bar.position.set(cx, 2.24, 1.62);
      bodyGroup.add(bar);
    });

    // Roof floodlight bar
    const roofBar = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.14, 0.18), darkSteel));
    roofBar.position.set(0, 2.9, -0.45);
    bodyGroup.add(roofBar);
    ([-0.5, -0.17, 0.17, 0.5] as const).forEach((lx) => {
      const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.1, 10), floodMat);
      lamp.rotation.x = Math.PI / 2;
      lamp.position.set(lx, 2.9, -0.56);
      bodyGroup.add(lamp);
    });

    addVehicleLights(rig, bodyGroup, 0.88, 1.62, -2.22, 0.84, 2.24);
    addDecalPlate(rig, bodyGroup, 1.55, 0.44, new THREE.Vector3(1.09, 1.62, 0.0), Math.PI / 2);
  },
};

export default objectPlugin;
