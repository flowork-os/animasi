import * as THREE from 'three';
import type { VClipCharacterStyle } from '../../sim/vclip/index.ts';

export type VClipGender = 'girl' | 'boy';

export interface VClipCharacterRig {
  gender: VClipGender;
  root: THREE.Group;
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  hairTail?: THREE.Mesh;
  coatTail?: THREE.Mesh;
  updateStyle: (style: VClipCharacterStyle) => void;
  dispose: () => void;
}

/**
 * Builds a proportional stylized 3D human character (~1.68m girl / ~1.78m boy)
 * with articulated joints, layered hair, coat/hoodie silhouette, and feet resting at y=0.
 */
export function createVClipCharacterRig(
  gender: VClipGender,
  initialStyle: VClipCharacterStyle,
): VClipCharacterRig {
  const isGirl = gender === 'girl';
  const scale = isGirl ? 0.96 : 1.02;

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  const skinMat = trackMat(new THREE.MeshStandardMaterial({ color: initialStyle.skinColor, roughness: 0.62, metalness: 0.02 }));
  const hairMat = trackMat(new THREE.MeshStandardMaterial({ color: initialStyle.hairColor, roughness: 0.48, metalness: 0.08 }));
  const outfitMat = trackMat(new THREE.MeshStandardMaterial({ color: initialStyle.outfitColor, roughness: 0.84, metalness: 0.04 }));
  const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: initialStyle.accentColor, roughness: 0.78, metalness: 0.06 }));
  const shoeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1b1d22', roughness: 0.36, metalness: 0.14 }));
  const eyeMat = trackMat(new THREE.MeshStandardMaterial({ color: '#121318', roughness: 0.25, metalness: 0.1 }));

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Hips sit at ~0.88m above ground (thigh 0.42 + calf 0.40 + shoe 0.06)
  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isGirl ? 0.26 : 0.28, 0.14, isGirl ? 0.18 : 0.19)),
    isGirl ? outfitMat : accentMat,
  );
  pelvisMesh.position.y = -0.01;
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  let coatTail: THREE.Mesh | undefined;
  if (isGirl) {
    // Pleated midi skirt / trench lower flare
    coatTail = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(0.145, 0.245, 0.34, 14)),
      outfitMat,
    );
    coatTail.position.y = -0.15;
    coatTail.castShadow = true;
    hips.add(coatTail);
  }

  // Spine & torso
  const spine = new THREE.Group();
  spine.position.y = 0.06;
  hips.add(spine);

  const torsoW = isGirl ? 0.26 : 0.34;
  const torsoH = isGirl ? 0.42 : 0.46;
  const torsoD = isGirl ? 0.16 : 0.2;
  const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(torsoW, torsoH, torsoD)), outfitMat);
  torso.position.y = torsoH * 0.5;
  torso.castShadow = true;
  spine.add(torso);

  // Collar / scarf accent
  const collar = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(isGirl ? 0.095 : 0.105, isGirl ? 0.125 : 0.135, 0.08, 12)),
    accentMat,
  );
  collar.position.set(0, torsoH + 0.01, 0.01);
  spine.add(collar);

  // Subtle jacket lapel / front shirt strip
  const lapel = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(isGirl ? 0.06 : 0.09, torsoH * 0.72, torsoD + 0.018)),
    accentMat,
  );
  lapel.position.set(0, torsoH * 0.52, 0.008);
  spine.add(lapel);

  // Neck & Head
  const head = new THREE.Group();
  head.position.y = torsoH + 0.05;
  spine.add(head);

  const neck = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 10)), skinMat);
  neck.position.y = 0.04;
  head.add(neck);

  const skull = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.118, 18, 16)), skinMat);
  skull.scale.set(0.95, 1.07, 1.0);
  skull.position.y = 0.18;
  skull.castShadow = true;
  head.add(skull);

  // Subtle stylized eyes & brows
  const eyeGeo = trackGeo(new THREE.SphereGeometry(0.012, 8, 8));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.04, 0.19, 0.108);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.04, 0.19, 0.108);
  head.add(leftEye, rightEye);

  // Hair cap
  const hairCap = new THREE.Mesh(
    trackGeo(new THREE.SphereGeometry(0.128, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.6)),
    hairMat,
  );
  hairCap.scale.set(0.98, 1.07, 1.04);
  hairCap.position.set(0, 0.19, -0.012);
  hairCap.castShadow = true;
  head.add(hairCap);

  const bangs = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.055, 0.036)), hairMat);
  bangs.position.set(0, 0.258, 0.072);
  bangs.rotation.x = 0.36;
  head.add(bangs);

  let hairTail: THREE.Mesh | undefined;
  if (isGirl) {
    hairTail = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.085, 0.115, 0.34, 12)), hairMat);
    hairTail.position.set(0, 0.06, -0.095);
    hairTail.rotation.x = 0.14;
    hairTail.castShadow = true;
    head.add(hairTail);
  } else {
    const sideBack = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.22, 0.13, 0.09)), hairMat);
    sideBack.position.set(0, 0.19, -0.085);
    head.add(sideBack);
  }

  // Arms helper
  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (torsoW * 0.5 + 0.048), torsoH - 0.035, 0);
    spine.add(shoulder);

    const upperArm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isGirl ? 0.04 : 0.048, isGirl ? 0.036 : 0.044, 0.28, 10)),
      outfitMat,
    );
    upperArm.position.y = -0.14;
    upperArm.castShadow = true;
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isGirl ? 0.034 : 0.041, isGirl ? 0.029 : 0.035, 0.25, 10)),
      outfitMat,
    );
    forearm.position.y = -0.125;
    forearm.castShadow = true;
    elbow.add(forearm);

    const hand = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.032, 10, 10)), skinMat);
    hand.position.y = -0.265;
    elbow.add(hand);

    return { shoulder, elbow };
  };

  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);

  // Legs helper
  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * (isGirl ? 0.075 : 0.088), -0.04, 0);
    hips.add(hip);

    const thigh = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isGirl ? 0.056 : 0.066, isGirl ? 0.048 : 0.056, 0.42, 10)),
      isGirl ? skinMat : accentMat,
    );
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.42;
    hip.add(knee);

    const calf = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isGirl ? 0.045 : 0.054, isGirl ? 0.034 : 0.042, 0.38, 10)),
      isGirl ? skinMat : accentMat,
    );
    calf.position.y = -0.19;
    calf.castShadow = true;
    knee.add(calf);

    // Boot/shoe sole lands cleanly at y=0 in root space (0.88 - 0.04 - 0.42 - 0.38 = 0.04)
    const shoe = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.09, 0.07, 0.2)), shoeMat);
    shoe.position.set(0, -0.405, 0.045);
    shoe.castShadow = true;
    knee.add(shoe);

    return { hip, knee };
  };

  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);

  const updateStyle = (style: VClipCharacterStyle) => {
    skinMat.color.set(style.skinColor);
    hairMat.color.set(style.hairColor);
    outfitMat.color.set(style.outfitColor);
    accentMat.color.set(style.accentColor);
  };

  const dispose = () => {
    geometries.forEach((g) => g.dispose());
    materials.forEach((m) => m.dispose());
  };

  return {
    gender,
    root,
    hips,
    spine,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    hairTail,
    coatTail,
    updateStyle,
    dispose,
  };
}
