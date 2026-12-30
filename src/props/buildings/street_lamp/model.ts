import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 29,
  id: 'street_lamp',
  name: 'Lampu Jalan',
  category: 'dekorasi',
  interaction: 'static',
  defaultColor: '#475569',
  defaultScale: 1,
  halfExtents: { x: 0.35, y: 3, z: 0.35 },
  mass: 300,
  maxSpeed: 0,
  tags: ['lampu', 'malam', 'jalan'],
  description: 'Tiang lampu jalan LED modern dengan dasar oktagonal, lengan melengkung, dan pendaran cahaya malam lembut.',
  build3D({ rig, bodyGroup, paintMat, darkSteel }) {
    paintMat.roughness = 0.42;
    paintMat.metalness = 0.65;
    paintMat.needsUpdate = true;

    // Stepped octagonal pedestal base with flange & anchor bolts
    const plinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.18, 8), darkSteel), true, true);
    plinth.position.y = 0.09;
    bodyGroup.add(plinth);
    const collar = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.56, 8), paintMat), true, true);
    collar.position.y = 0.46;
    bodyGroup.add(collar);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 6), mat('#94a3b8', 0.3, 0.8));
      bolt.position.set(Math.cos(a) * 0.25, 0.2, Math.sin(a) * 0.25);
      bodyGroup.add(bolt);
    }

    // Main tapered shaft & decorative ring + maintenance access door
    const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.13, 4.95, 12), paintMat), true, true);
    pole.position.y = 3.2;
    bodyGroup.add(pole);
    const doorPlate = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.48, 0.04), darkSteel);
    doorPlate.position.set(0, 1.35, 0.115);
    bodyGroup.add(doorPlate);
    const midRing = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.022, 8, 16), darkSteel);
    midRing.rotation.x = Math.PI / 2;
    midRing.position.y = 4.6;
    bodyGroup.add(midRing);

    // Swept gooseneck curved arm using TubeGeometry
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 5.45, 0),
      new THREE.Vector3(0, 5.95, 0.22),
      new THREE.Vector3(0, 6.12, 0.72),
      new THREE.Vector3(0, 6.02, 1.24),
    ]);
    const arm = shadow(new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 8, false), paintMat));
    bodyGroup.add(arm);

    // Decorative curved brace gusset under arm
    const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 6), darkSteel);
    brace.position.set(0, 5.56, 0.34);
    brace.rotation.x = -0.85;
    bodyGroup.add(brace);

    // Aerodynamic LED cobra-head luminaire housing with heat-sink fins
    const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.78), darkSteel));
    head.position.set(0, 6.0, 1.42);
    head.rotation.x = 0.08;
    bodyGroup.add(head);
    const cap = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 0.56), paintMat));
    cap.position.set(0, 6.09, 1.38);
    cap.rotation.x = 0.08;
    bodyGroup.add(cap);
    for (let f = -0.22; f <= 0.16; f += 0.12) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.04, 0.03), mat('#1e293b', 0.5, 0.7));
      fin.position.set(0, 6.1, 1.36 + f);
      bodyGroup.add(fin);
    }

    // Glowing warm LED diffuser panel (auto-driven by timeOfDay & autoDayNight via rig.lampBulbMeshes)
    const bulbMat = mat('#fef9c3', 0.15, 0.04, {
      emissive: new THREE.Color('#fde047'),
      emissiveIntensity: 0.4,
    });
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.06, 0.56), bulbMat);
    bulb.position.set(0, 5.91, 1.44);
    bulb.rotation.x = 0.08;
    bodyGroup.add(bulb);
    rig.lampBulbMeshes.push(bulb);

    // Translucent soft downward volumetric light pool cone (fades in automatically at dusk/night)
    const haloMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
    });
    const halo = new THREE.Mesh(new THREE.ConeGeometry(2.55, 5.8, 18, 1, true), haloMat);
    halo.name = 'lamp_halo';
    halo.position.set(0, 2.98, 1.44);
    bodyGroup.add(halo);
  },
};

export default objectPlugin;
