import * as THREE from 'three';
import type { ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';

const objectPlugin: ObjectPlugin = {
  order: 30,
  id: 'monkey',
  name: 'Monyet',
  category: 'animal',
  interaction: 'animal',
  defaultColor: '#92400e',
  defaultScale: 1,
  halfExtents: { x: 0.28, y: 0.58, z: 0.38 },
  mass: 18,
  maxSpeed: 6.5,
  tags: ['hewan', 'monyet', 'liar', 'hutan'],
  description:
    'Monyet lincah cokelat hangat berwajah krem ramah, telinga bulat lebar, lengan panjang, dan ekor melingkar ceria.',
  build3D({ rig, bodyGroup, paintMat }) {
    const faceMat = mat('#fde68a', 0.8, 0.0);
    const noseMat = mat('#1c1917', 0.32, 0.1);
    const bellyMat = mat('#fcd34d', 0.86, 0.0);

    const torsoGroup = new THREE.Group();
    torsoGroup.name = 'animal_body';
    torsoGroup.position.set(0, 0.56, 0);

    const torso = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.18, 0.32, 6, 12), paintMat));
    torso.scale.set(0.96, 1.0, 0.88);
    torsoGroup.add(torso);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), bellyMat);
    belly.scale.set(0.88, 1.15, 0.55);
    belly.position.set(0, -0.02, -0.115);
    torsoGroup.add(belly);

    const headPivot = new THREE.Group();
    headPivot.name = 'animal_head';
    headPivot.position.set(0, 0.26, 0);

    const skull = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.185, 14, 12), paintMat));
    skull.position.set(0, 0.12, 0);
    headPivot.add(skull);

    // Friendly heart-shaped light face mask
    const face = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10), faceMat);
    face.scale.set(1.06, 0.88, 0.55);
    face.position.set(0, 0.09, -0.13);
    headPivot.add(face);

    const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), faceMat);
    muzzle.scale.set(1.18, 0.72, 0.85);
    muzzle.position.set(0, 0.03, -0.18);
    headPivot.add(muzzle);

    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), noseMat);
      eye.position.set(s * 0.068, 0.13, -0.195);
      headPivot.add(eye);

      const earPivot = new THREE.Group();
      earPivot.name = s < 0 ? 'animal_ear_l' : 'animal_ear_r';
      earPivot.position.set(s * 0.19, 0.13, 0.0);
      const ear = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), paintMat));
      ear.scale.set(0.5, 1.0, 0.9);
      earPivot.add(ear);
      const inner = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), faceMat);
      inner.scale.set(0.42, 0.75, 0.7);
      inner.position.set(0, 0, -0.025);
      earPivot.add(inner);
      headPivot.add(earPivot);
    }
    torsoGroup.add(headPivot);

    // Playful curled tail
    const tailPivot = new THREE.Group();
    tailPivot.name = 'animal_tail';
    tailPivot.position.set(0, -0.12, 0.16);
    const tail1 = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.34, 4, 8), paintMat));
    tail1.position.set(0, 0.06, 0.18);
    tail1.rotation.x = Math.PI / 2 - 0.55;
    tailPivot.add(tail1);
    const curl = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 6, 12, Math.PI * 1.4), paintMat));
    curl.position.set(0, 0.28, 0.32);
    curl.rotation.y = Math.PI / 2;
    tailPivot.add(curl);
    torsoGroup.add(tailPivot);

    bodyGroup.add(torsoGroup);

    // 2 arms + 2 legs pushed into rig.limbs [FL, FR, BL, BR]
    for (const s of [-1, 1]) {
      const armPivot = new THREE.Group();
      armPivot.position.set(s * 0.21, 0.64, -0.02);
      const arm = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.044, 0.34, 4, 8), paintMat));
      arm.position.y = -0.18;
      armPivot.add(arm);
      const hand = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), faceMat);
      hand.position.y = -0.37;
      armPivot.add(hand);
      bodyGroup.add(armPivot);
      rig.limbs.push(armPivot);
    }
    for (const s of [-1, 1]) {
      const legPivot = new THREE.Group();
      legPivot.position.set(s * 0.12, 0.32, 0.0);
      const leg = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.22, 4, 8), paintMat));
      leg.position.y = -0.14;
      legPivot.add(leg);
      const foot = new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 8), faceMat);
      foot.scale.set(0.95, 0.55, 1.35);
      foot.position.set(0, -0.28, -0.03);
      legPivot.add(foot);
      bodyGroup.add(legPivot);
      rig.limbs.push(legPivot);
    }
  },
};

export default objectPlugin;
