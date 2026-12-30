import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow, addDecalPlate } from '../../../objects/shared.ts';
import {
  addBadgePlate,
  addProLightCluster,
  addProWheelPair,
} from '../../../engine/realisticCarParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 6,
  id: 'cargo_trailer',
  name: 'Trailer Kontainer',
  category: 'kendaraan',
  interaction: 'trailer',
  defaultColor: '#cbd5e1',
  defaultScale: 1,
  halfExtents: { x: 1.3, y: 1.7, z: 3.4 },
  mass: 4200,
  maxSpeed: 20,
  tags: ['trailer', 'gandeng', 'kontainer'],
  description: 'Trailer kontainer ISO baja bergelombang lengkap dengan rangka chasis, kaki penyangga, dan kunci pintu belakang (C).',
  build3D({ rig, root, bodyGroup, paintMat, darkSteel, chassisMat, trimMat }) {
    const aluMat = mat('#cbd5e1', 0.28, 0.78);
    const rubberMat = mat('#111419', 0.88, 0.06);

    // Dual chassis I-beam rails + drawbar coupling + retracted landing gear legs
    for (const sx of [-0.58, 0.58]) {
      const rail = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 6.45), chassisMat));
      rail.position.set(sx, 0.68, 0);
      bodyGroup.add(rail);
      // Landing gear legs near front
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.44, 0.1), darkSteel));
      leg.position.set(sx * 1.4, 0.44, -2.0);
      bodyGroup.add(leg);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.18), darkSteel);
      foot.position.set(sx * 1.4, 0.22, -2.0);
      bodyGroup.add(foot);
      // Rear tandem mudguards + mudflaps
      const mud = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.06, 2.3), rubberMat));
      mud.position.set(sx * 2.02, 1.0, 2.0);
      bodyGroup.add(mud);
      const flap = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.38, 0.04), rubberMat);
      flap.position.set(sx * 2.02, 0.6, 3.16);
      bodyGroup.add(flap);
    }

    const drawbar = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 1.42), darkSteel));
    drawbar.position.set(0, 0.62, -3.56);
    bodyGroup.add(drawbar);
    const hitchRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.035, 8, 16), aluMat);
    hitchRing.rotation.x = Math.PI / 2;
    hitchRing.position.set(0, 0.62, -4.28);
    bodyGroup.add(hitchRing);

    // Corrugated ISO shipping container box with extruded corner castings
    const container = shadow(new THREE.Mesh(new THREE.BoxGeometry(2.46, 2.38, 6.12), paintMat));
    container.position.set(0, 1.98, 0.1);
    bodyGroup.add(container);

    for (let z = -2.6; z <= 2.9; z += 0.55) {
      const rib = new THREE.Mesh(new THREE.BoxGeometry(2.51, 2.18, 0.09), trimMat);
      rib.position.set(0, 1.98, z);
      bodyGroup.add(rib);
    }
    // Corner ISO posts & horizontal top/bottom rails
    for (const sx of [-1.22, 1.22]) {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 6.2), darkSteel);
      topRail.position.set(sx, 3.14, 0.1);
      bodyGroup.add(topRail);
      const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 6.2), darkSteel);
      botRail.position.set(sx, 0.82, 0.1);
      bodyGroup.add(botRail);
      for (const sz of [-2.94, 3.14]) {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.42, 0.12), darkSteel);
        post.position.set(sx, 1.98, sz);
        bodyGroup.add(post);
      }
    }

    // Rear barn doors with vertical stainless lock rods
    const seam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.28, 0.04), darkSteel);
    seam.position.set(0, 1.98, 3.18);
    bodyGroup.add(seam);
    for (const lx of [-0.42, -0.18, 0.18, 0.42]) {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 2.2, 8), aluMat);
      rod.position.set(lx, 1.98, 3.2);
      bodyGroup.add(rod);
    }

    // Side amber marker lamps
    for (const sx of [-1.27, 1.27]) {
      for (const sz of [-2.2, 0.1, 2.4]) {
        const m = new THREE.Mesh(
          new THREE.BoxGeometry(0.03, 0.06, 0.12),
          mat('#f59e0b', 0.2, 0.1, { emissive: new THREE.Color('#f59e0b'), emissiveIntensity: 0.7 }),
        );
        m.position.set(sx, 0.84, sz);
        bodyGroup.add(m);
      }
    }

    // Twin-axle pro wheels
    for (const rz of [1.45, 2.55]) {
      addProWheelPair(rig, root, {
        xOffset: 1.15,
        yCenter: 0.48,
        zPos: rz,
        radius: 0.48,
        width: 0.36,
        steerable: false,
        spokeCount: 8,
        spokeStyle: 'twin_spoke',
        rimColor: '#94a3b8',
        caliperColor: '#334155',
        centerLockColor: '#1e293b',
      });
    }

    addProLightCluster(rig, bodyGroup, {
      frontX: 1.0,
      frontY: 0.72,
      frontZ: -2.98,
      frontW: 0.12,
      frontH: 0.08,
      rearX: 0.96,
      rearY: 0.68,
      rearZ: 3.2,
      rearW: 0.34,
      rearH: 0.12,
    });
    addBadgePlate(bodyGroup, 'ISO-40FT', 0.54, 0.14, new THREE.Vector3(0, 0.68, 3.22), 0, '#f8fafc', '#0f172a', '#2563eb');
    addDecalPlate(rig, bodyGroup, 3.6, 0.9, new THREE.Vector3(1.29, 2.0, 0.1), Math.PI / 2);
  },
};

export default objectPlugin;
