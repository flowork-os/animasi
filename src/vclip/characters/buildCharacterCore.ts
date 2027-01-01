import * as THREE from 'three';

export type VClipGender = 'girl' | 'boy';

export interface VClipCharacterSockets {
  hips: THREE.Group;
  spine: THREE.Group;
  head: THREE.Group;
  hatSocket: THREE.Group;
  collarSocket: THREE.Group;
  torsoSocket: THREE.Group;
  pelvisSocket: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  handRSocket: THREE.Group;
  handLSocket: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  footLSocket: THREE.Group;
  footRSocket: THREE.Group;
  torsoDims: { w: number; h: number; d: number };
}

export interface VClipCoreRig extends VClipCharacterSockets {
  gender: VClipGender;
  root: THREE.Group;
  hairTail?: THREE.Mesh;
  leftEye: THREE.Mesh;
  rightEye: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  bangs: THREE.Mesh;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  outfitMat: THREE.MeshStandardMaterial;
  accentMat: THREE.MeshStandardMaterial;
  hairTopMeshes: THREE.Object3D[];
  dispose: () => void;
}

/**
 * Shared articulated human skeleton (~1.68m girl / ~1.78m boy) exposing standardized
 * plug-in sockets for outfits, hats, shoes, and handheld/body accessories.
 */
export function buildCharacterCore(
  gender: VClipGender,
  heightScale: number,
  initial: { skinColor: string; hairColor: string; outfitColor: string; accentColor: string },
): VClipCoreRig {
  const isGirl = gender === 'girl';
  const geos: THREE.BufferGeometry[] = [];
  const mats: THREE.Material[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => (geos.push(g), g);
  const tm = <T extends THREE.Material>(m: T): T => (mats.push(m), m);

  const skinMat = tm(new THREE.MeshStandardMaterial({ color: initial.skinColor, roughness: 0.62, metalness: 0.02 }));
  const hairMat = tm(new THREE.MeshStandardMaterial({ color: initial.hairColor, roughness: 0.48, metalness: 0.08 }));
  const outfitMat = tm(new THREE.MeshStandardMaterial({ color: initial.outfitColor, roughness: 0.84, metalness: 0.04 }));
  const accentMat = tm(new THREE.MeshStandardMaterial({ color: initial.accentColor, roughness: 0.72, metalness: 0.06 }));
  const eyeMat = tm(new THREE.MeshStandardMaterial({ color: '#121318', roughness: 0.2, metalness: 0.1 }));

  const root = new THREE.Group();
  root.scale.setScalar(heightScale);

  const hips = new THREE.Group();
  hips.position.y = 0.88;
  root.add(hips);

  const pelvisSocket = new THREE.Group();
  hips.add(pelvisSocket);

  const spine = new THREE.Group();
  spine.position.y = 0.06;
  hips.add(spine);

  const torsoW = isGirl ? 0.26 : 0.34;
  const torsoH = isGirl ? 0.42 : 0.46;
  const torsoD = isGirl ? 0.16 : 0.2;

  const torsoSocket = new THREE.Group();
  spine.add(torsoSocket);

  const collarSocket = new THREE.Group();
  collarSocket.position.set(0, torsoH + 0.01, 0.01);
  spine.add(collarSocket);

  const head = new THREE.Group();
  head.position.y = torsoH + 0.05;
  spine.add(head);

  const neck = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.048, 0.056, 0.1, 10)), skinMat);
  neck.position.y = 0.04;
  const skull = new THREE.Mesh(tg(new THREE.SphereGeometry(0.118, 18, 16)), skinMat);
  skull.scale.set(0.95, 1.07, 1.0);
  skull.position.y = 0.18;
  skull.castShadow = true;

  const eyeGeo = tg(new THREE.SphereGeometry(0.012, 8, 8));
  const leftEye = new THREE.Mesh(eyeGeo, eyeMat);
  leftEye.position.set(-0.04, 0.19, 0.112);
  const rightEye = new THREE.Mesh(eyeGeo, eyeMat);
  rightEye.position.set(0.04, 0.19, 0.112);

  const browGeo = tg(new THREE.BoxGeometry(0.032, 0.006, 0.008));
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.04, 0.218, 0.111);
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.04, 0.218, 0.111);

  const mouthMat = tm(new THREE.MeshStandardMaterial({ color: '#7f3a3a', roughness: 0.45, metalness: 0.02 }));
  const mouth = new THREE.Mesh(tg(new THREE.BoxGeometry(0.034, 0.011, 0.009)), mouthMat);
  mouth.position.set(0, 0.142, 0.111);
  mouth.scale.set(1, 0.35, 1);

  const hairCap = new THREE.Mesh(tg(new THREE.SphereGeometry(0.128, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.54)), hairMat);
  hairCap.scale.set(0.98, 1.07, 1.04);
  hairCap.position.set(0, 0.20, -0.018);
  hairCap.rotation.x = -0.50;
  hairCap.castShadow = true;
  const bangs = new THREE.Mesh(tg(new THREE.BoxGeometry(0.155, 0.042, 0.028)), hairMat);
  bangs.position.set(0, 0.264, 0.068);
  bangs.rotation.x = 0.20;
  head.add(neck, skull, leftEye, rightEye, leftBrow, rightBrow, mouth, hairCap, bangs);

  let hairTail: THREE.Mesh | undefined;
  if (isGirl) {
    hairTail = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.085, 0.115, 0.34, 12)), hairMat);
    hairTail.position.set(0, 0.06, -0.095);
    hairTail.rotation.x = 0.14;
    hairTail.castShadow = true;
    head.add(hairTail);
  } else {
    const back = new THREE.Mesh(tg(new THREE.BoxGeometry(0.22, 0.13, 0.09)), hairMat);
    back.position.set(0, 0.19, -0.085);
    head.add(back);
  }

  const hatSocket = new THREE.Group();
  hatSocket.position.set(0, 0.275, 0);
  head.add(hatSocket);

  const makeArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (torsoW * 0.5 + 0.048), torsoH - 0.035, 0);
    spine.add(shoulder);
    const upper = new THREE.Mesh(tg(new THREE.CylinderGeometry(isGirl ? 0.04 : 0.048, isGirl ? 0.036 : 0.044, 0.28, 10)), outfitMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    const fore = new THREE.Mesh(tg(new THREE.CylinderGeometry(isGirl ? 0.034 : 0.041, isGirl ? 0.029 : 0.035, 0.25, 10)), outfitMat);
    fore.position.y = -0.125;
    fore.castShadow = true;
    const hand = new THREE.Mesh(tg(new THREE.SphereGeometry(0.032, 10, 10)), skinMat);
    hand.position.y = -0.265;
    const handSocket = new THREE.Group();
    handSocket.position.y = -0.275;
    elbow.add(fore, hand, handSocket);
    shoulder.add(upper, elbow);
    return { shoulder, elbow, handSocket };
  };

  const makeLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * (isGirl ? 0.075 : 0.088), -0.04, 0);
    hips.add(hip);
    const legMat = isGirl ? skinMat : accentMat;
    const thigh = new THREE.Mesh(tg(new THREE.CylinderGeometry(isGirl ? 0.056 : 0.066, isGirl ? 0.048 : 0.056, 0.42, 10)), legMat);
    thigh.position.y = -0.21;
    thigh.castShadow = true;
    const knee = new THREE.Group();
    knee.position.y = -0.42;
    const calf = new THREE.Mesh(tg(new THREE.CylinderGeometry(isGirl ? 0.045 : 0.054, isGirl ? 0.034 : 0.042, 0.38, 10)), legMat);
    calf.position.y = -0.19;
    calf.castShadow = true;
    const footSocket = new THREE.Group();
    footSocket.position.set(0, -0.39, 0);
    knee.add(calf, footSocket);
    hip.add(thigh, knee);
    return { hip, knee, footSocket };
  };

  const la = makeArm(-1);
  const ra = makeArm(1);
  const ll = makeLeg(-1);
  const rl = makeLeg(1);

  return {
    gender, root, hips, spine, head, hatSocket, collarSocket, torsoSocket, pelvisSocket,
    leftShoulder: la.shoulder, leftElbow: la.elbow, handLSocket: la.handSocket,
    rightShoulder: ra.shoulder, rightElbow: ra.elbow, handRSocket: ra.handSocket,
    leftHip: ll.hip, leftKnee: ll.knee, footLSocket: ll.footSocket,
    rightHip: rl.hip, rightKnee: rl.knee, footRSocket: rl.footSocket,
    torsoDims: { w: torsoW, h: torsoH, d: torsoD },
    hairTail, leftEye, rightEye, leftBrow, rightBrow, mouth, bangs,
    skinMat, hairMat, outfitMat, accentMat, hairTopMeshes: [hairCap],
    dispose: () => { geos.forEach((g) => g.dispose()); mats.forEach((m) => m.dispose()); },
  };
}
