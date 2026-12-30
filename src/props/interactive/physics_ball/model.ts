import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { getPlayBallTexture } from '../../../engine/environmentParts.ts';

const objectPlugin: ObjectPlugin = {
  order: 33,
  id: 'physics_ball',
  name: 'Bola Fisika',
  category: 'dekorasi',
  interaction: 'dynamic',
  defaultColor: '#ec4899',
  defaultScale: 1,
  halfExtents: { x: 1, y: 1, z: 1 },
  mass: 160,
  maxSpeed: 0,
  tags: ['bola', 'dinamis', 'main'],
  description: 'Bola pantai/arena berpanel mengilap dengan jahitan karet & katup udara yang menggelinding mulus.',
  build3D({ obj, rig, bodyGroup }) {
    // Pivot bodyGroup at the sphere center (y = radius = 1.0) so rolling NEVER swings underground!
    bodyGroup.position.y = 1.0;

    const tex = getPlayBallTexture(obj.color || '#ec4899');
    const ballMat = mat('#ffffff', 0.24, 0.08, { map: tex });
    rig.paintMaterials.length = 0;
    rig.paintMaterials.push(ballMat);

    const ball = shadow(new THREE.Mesh(new THREE.SphereGeometry(1.0, 28, 22), ballMat), true, true);
    bodyGroup.add(ball);

    // Molded glossy polar button caps + rubber air-valve plug
    const capMat = mat('#facc15', 0.26, 0.14);
    for (const sy of [-0.99, 0.99]) {
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.06, 16), capMat);
      cap.position.y = sy;
      bodyGroup.add(cap);
    }
    const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 8), mat('#1e293b', 0.6, 0.1));
    valve.position.set(0.14, 0.98, 0);
    bodyGroup.add(valve);

    // Clean equator rubber seam band
    const seam = new THREE.Mesh(new THREE.TorusGeometry(0.995, 0.024, 8, 32), mat('#e2e8f0', 0.35, 0.12));
    seam.rotation.x = Math.PI / 2;
    bodyGroup.add(seam);
  },
};

export default objectPlugin;
