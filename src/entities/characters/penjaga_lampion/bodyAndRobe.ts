import * as THREE from 'three';
import type { ModelRig } from '../../../objects/types.ts';
import { shadow } from '../../../objects/shared.ts';

export interface LampionMats {
  paintMat: THREE.MeshStandardMaterial;
  darkCloth: THREE.MeshStandardMaterial;
  warmCream: THREE.MeshStandardMaterial;
  skinTone: THREE.MeshStandardMaterial;
  bambooMat: THREE.MeshStandardMaterial;
  hatMat: THREE.MeshStandardMaterial;
  goldTrim: THREE.MeshStandardMaterial;
  crimsonSilk: THREE.MeshStandardMaterial;
  lanternPaper: THREE.MeshStandardMaterial;
  lanternCore: THREE.MeshStandardMaterial;
  eyeGlow: THREE.MeshStandardMaterial;
  bootLeather: THREE.MeshStandardMaterial;
}

export function buildLampionBodyAndRobe(rig: ModelRig, bodyGroup: THREE.Group, m: LampionMats): THREE.Group {
  const pelvis = new THREE.Group();
  pelvis.name = 'nat_pelvis';
  pelvis.position.set(0, 1.02, 0);
  bodyGroup.add(pelvis);

  const hipWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.28, 12), m.paintMat));
  hipWrap.scale.set(1.1, 1, 0.78);
  hipWrap.position.y = 0.02;
  pelvis.add(hipWrap);

  const skirtL = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.48, 0.42, 10), m.paintMat));
  skirtL.scale.set(0.95, 1, 0.72);
  skirtL.position.set(0, -0.18, 0.02);
  pelvis.add(skirtL);

  (['l', 'r'] as const).forEach((side) => {
    const sign = side === 'l' ? -1 : 1;
    const thighPivot = new THREE.Group();
    thighPivot.name = `nat_thigh_${side}`;
    thighPivot.position.set(sign * 0.2, 0, 0);

    const thighMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.145, 0.24, 6, 12), m.darkCloth));
    thighMesh.position.y = -0.23;
    thighPivot.add(thighMesh);

    const shinPivot = new THREE.Group();
    shinPivot.name = `nat_shin_${side}`;
    shinPivot.position.set(0, -0.46, 0);
    const calfMesh = shadow(new THREE.Mesh(new THREE.CapsuleGeometry(0.125, 0.24, 6, 12), m.darkCloth));
    calfMesh.position.y = -0.23;
    shinPivot.add(calfMesh);
    const shinWrap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.138, 0.128, 0.26, 10), m.warmCream));
    shinWrap.position.y = -0.29;
    shinPivot.add(shinWrap);
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.018, 6, 12), m.crimsonSilk);
    band.rotation.x = Math.PI / 2;
    band.position.y = -0.21;
    shinPivot.add(band);

    const footPivot = new THREE.Group();
    footPivot.name = `nat_foot_${side}`;
    footPivot.position.set(0, -0.46, 0);
    const shoe = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.1, 0.42), m.bootLeather));
    shoe.position.set(0, -0.05, -0.09);
    footPivot.add(shoe);
    const toeCap = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.09, 10), m.warmCream));
    toeCap.rotation.z = Math.PI / 2;
    toeCap.position.set(0, -0.055, -0.26);
    footPivot.add(toeCap);

    shinPivot.add(footPivot);
    thighPivot.add(shinPivot);
    pelvis.add(thighPivot);
    rig.limbs.push(thighPivot);
  });

  const spine = new THREE.Group();
  spine.name = 'nat_spine';
  spine.position.set(0, 0.1, 0);
  pelvis.add(spine);

  const torso = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.34, 0.72, 12), m.paintMat));
  torso.scale.set(1.16, 1, 0.74);
  torso.position.y = 0.38;
  spine.add(torso);

  for (const s of [-1, 1]) {
    const lapel = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.56, 0.09), m.warmCream));
    lapel.position.set(s * 0.14, 0.48, -0.23);
    lapel.rotation.z = s * 0.44;
    spine.add(lapel);
  }

  const obi = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.37, 0.38, 0.2, 14), m.crimsonSilk));
  obi.scale.set(1.14, 1, 0.78);
  obi.position.y = 0.08;
  spine.add(obi);
  const charm = shadow(new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), m.goldTrim));
  charm.position.set(0, 0.08, -0.31);
  spine.add(charm);

  const gourd = shadow(new THREE.Mesh(new THREE.SphereGeometry(0.16, 12, 10), m.bambooMat));
  gourd.scale.set(0.95, 1.35, 0.95);
  gourd.position.set(-0.18, 0.46, 0.3);
  gourd.rotation.z = 0.32;
  spine.add(gourd);
  const gourdNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 0.18, 10), m.goldTrim);
  gourdNeck.position.set(-0.24, 0.68, 0.3);
  gourdNeck.rotation.z = 0.32;
  spine.add(gourdNeck);

  const scarfCollar = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.085, 8, 16), m.crimsonSilk));
  scarfCollar.rotation.x = Math.PI / 2;
  scarfCollar.position.set(0, 0.74, 0);
  spine.add(scarfCollar);

  const tail1 = new THREE.Group();
  tail1.name = 'nat_tail_1';
  tail1.position.set(-0.08, 0.72, 0.26);
  const t1Mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.44, 0.045), m.crimsonSilk));
  t1Mesh.position.set(0, -0.22, 0);
  tail1.add(t1Mesh);

  const tail2 = new THREE.Group();
  tail2.name = 'nat_tail_2';
  tail2.position.set(0, -0.44, 0);
  const t2Mesh = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.44, 0.038), m.warmCream));
  t2Mesh.position.set(0, -0.22, 0);
  tail2.add(t2Mesh);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 8), m.goldTrim);
  tassel.rotation.x = Math.PI;
  tassel.position.set(0, -0.48, 0);
  tail2.add(tassel);

  tail1.add(tail2);
  spine.add(tail1);
  return spine;
}
