import * as THREE from 'three';

export interface VClipLampRef {
  bulbMat: THREE.MeshStandardMaterial;
  light: THREE.PointLight | null;
  group: THREE.Group;
  baseZ: number;
}

export interface VClipCarRef {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
  seatAnchor: THREE.Group;
  passengerAnchor: THREE.Group;
}

export function createParkBench(): THREE.Group {
  const g = new THREE.Group();
  const woodMat = new THREE.MeshStandardMaterial({ color: '#6b4730', roughness: 0.78, metalness: 0.04 });
  const ironMat = new THREE.MeshStandardMaterial({ color: '#22262e', roughness: 0.42, metalness: 0.78 });

  // Seat slats positioned so top surface lands at y=0.45m
  for (let i = 0; i < 3; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.045, 0.14), woodMat);
    slat.position.set(0, 0.43, -0.16 + i * 0.16);
    slat.castShadow = true;
    slat.receiveShadow = true;
    g.add(slat);
  }
  // Backrest slats
  for (let i = 0; i < 2; i++) {
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.12, 0.04), woodMat);
    back.position.set(0, 0.68 + i * 0.16, -0.26 - i * 0.03);
    back.rotation.x = -0.18;
    back.castShadow = true;
    g.add(back);
  }
  // Legs & armrests
  for (const sx of [-0.74, 0.74]) {
    const frontLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.43, 0.06), ironMat);
    frontLeg.position.set(sx, 0.215, 0.18);
    const backLeg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.9, 0.06), ironMat);
    backLeg.position.set(sx, 0.45, -0.24);
    backLeg.rotation.x = -0.12;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.04, 0.48), ironMat);
    arm.position.set(sx, 0.63, -0.02);
    g.add(frontLeg, backLeg, arm);
  }
  return g;
}

export function createStreetLamp(withPointLight: boolean, baseZ: number): VClipLampRef {
  const group = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: '#1f2530', roughness: 0.38, metalness: 0.75 });
  const bulbMat = new THREE.MeshStandardMaterial({
    color: '#fff4d6',
    emissive: '#ffb347',
    emissiveIntensity: 2.6,
    roughness: 0.18,
  });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.2, 0.22, 10), poleMat);
  base.position.y = 0.11;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.072, 3.25, 10), poleMat);
  pole.position.y = 1.65;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.055, 0.055), poleMat);
  arm.position.set(-0.38, 3.24, 0);
  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 12), poleMat);
  hood.position.set(-0.74, 3.2, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), bulbMat);
  bulb.position.set(-0.74, 3.09, 0);

  // Soft warm optical halo + pavement pool (renders cleanly on SwiftShader / Eco too)
  const haloMat = new THREE.MeshBasicMaterial({
    color: '#ffbe6b',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const halo = new THREE.Mesh(new THREE.SphereGeometry(0.56, 12, 10), haloMat);
  halo.position.set(-0.74, 3.06, 0);

  const poolMat = new THREE.MeshBasicMaterial({
    color: '#ffba5c',
    transparent: true,
    opacity: 0.13,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const pool = new THREE.Mesh(new THREE.CircleGeometry(2.35, 24), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(-0.74, 0.03, 0);

  group.add(base, pole, arm, hood, bulb, halo, pool);

  let light: THREE.PointLight | null = null;
  if (withPointLight) {
    light = new THREE.PointLight('#ffbf6b', 20, 18, 1.6);
    light.position.set(-0.74, 2.85, 0);
    group.add(light);
  }
  return { bulbMat, light, group, baseZ };
}

export function createBusStopShelter(): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({ color: '#2b323d', roughness: 0.35, metalness: 0.8 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9ec5e6',
    transparent: true,
    opacity: 0.26,
    roughness: 0.1,
    metalness: 0.1,
  });
  const signMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', emissive: '#b45309', emissiveIntensity: 0.9 });

  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 1.45), metalMat);
  roof.position.y = 2.45;
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.25, 0.05), glassMat);
  back.position.set(0, 1.25, -0.64);
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.25, 1.28), glassMat);
  sideL.position.set(-1.62, 1.25, -0.02);
  g.add(roof, back, sideL);

  for (const sx of [-1.62, 0, 1.62]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.45, 0.08), metalMat);
    post.position.set(sx, 1.225, -0.64);
    g.add(post);
  }
  const adBox = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.2, 0.08), signMat);
  adBox.position.set(-1.05, 1.25, -0.58);
  g.add(adBox);
  return g;
}

export function createCruisingCar(initialColor: string): VClipCarRef {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: initialColor, roughness: 0.22, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.55, metalness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9db8d4',
    transparent: true,
    opacity: 0.28,
    roughness: 0.08,
    metalness: 0.18,
  });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff8e1', emissive: '#ffe9a8', emissiveIntensity: 3.2 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ff4d6d', emissive: '#e11d48', emissiveIntensity: 2.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.85, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c8d0dc', roughness: 0.24, metalness: 0.88 });

  // Lower chassis (length 4.2m along +Z, width 1.84m along X)
  const lower = new THREE.Mesh(new THREE.BoxGeometry(1.84, 0.56, 4.18), bodyMat);
  lower.position.y = 0.62;
  lower.castShadow = true;
  group.add(lower);

  // Hood & trunk sculpting
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 1.28), bodyMat);
  hood.position.set(0, 0.92, 1.32);
  group.add(hood);

  // Roof & slender pillars so characters inside read crisply with ample headroom
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 1.82), bodyMat);
  roof.position.set(0, 1.66, -0.18);
  group.add(roof);

  for (const sx of [-0.73, 0.73]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.84, 0.07), trimMat);
    aPillar.position.set(sx, 1.29, 0.78);
    aPillar.rotation.x = -0.38;
    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.82, 0.09), trimMat);
    cPillar.position.set(sx, 1.29, -1.1);
    cPillar.rotation.x = 0.32;
    group.add(aPillar, cPillar);
  }

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.78), glassMat);
  windshield.position.set(0, 1.29, 0.8);
  windshield.rotation.x = -0.38;
  group.add(windshield);

  // Subtle headlights & taillights
  for (const sx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.12, 0.06), headMat);
    hl.position.set(sx, 0.68, 2.09);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.06), tailMat);
    tl.position.set(sx, 0.72, -2.09);
    group.add(hl, tl);
  }

  // Dashboard & steering wheel inside cabin
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.24, 0.4), trimMat);
  dash.position.set(0, 0.88, 0.72);
  const wheel = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.025, 8, 16), trimMat);
  wheel.position.set(-0.36, 0.96, 0.46);
  wheel.rotation.x = -0.45;
  group.add(dash, wheel);

  // Wheels resting at y=0
  const wheels: THREE.Mesh[] = [];
  const tireGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.21, 0.21, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [
    [-0.9, 1.32],
    [0.9, 1.32],
    [-0.9, -1.32],
    [0.9, -1.32],
  ] as const) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, 0.34, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    group.add(tire);
    wheels.push(tire);
  }

  // Anchors for driver & passenger seated cleanly inside cabin
  const seatAnchor = new THREE.Group();
  seatAnchor.position.set(-0.36, 0.12, -0.14);
  const passengerAnchor = new THREE.Group();
  passengerAnchor.position.set(0.36, 0.12, -0.14);
  group.add(seatAnchor, passengerAnchor);

  return { group, bodyMat, wheels, seatAnchor, passengerAnchor };
}
