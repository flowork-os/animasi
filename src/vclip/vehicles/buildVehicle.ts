import * as THREE from 'three';

export interface VClipVehicleRef {
  group: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  wheels: THREE.Mesh[];
  seatAnchor: THREE.Group;
  passengerAnchor: THREE.Group;
  doorAnchorX: number;
  doorAnchorY: number;
  hideActorsInVehicle?: boolean;
  dispose: () => void;
}

export interface VehicleShellSpec {
  lowerW: number; lowerH: number; lowerL: number; lowerY: number;
  hoodH: number; hoodL: number; hoodZ: number;
  roofW: number; roofL: number; roofY: number; roofZ: number;
  wheelR: number; wheelX: number; wheelZ: number;
  seatY: number; seatZ: number;
}

/**
 * Shared composite multi-part PBR vehicle builder with clear interior visibility,
 * steering wheel, headlights/taillights, wheels resting flush at y=0, and clean disposal.
 */
export function buildVehicleFromSpec(initialColor: string, s: VehicleShellSpec): VClipVehicleRef {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: initialColor, roughness: 0.22, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#14171d', roughness: 0.58, metalness: 0.3 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9db8d4', transparent: true, opacity: 0.28, roughness: 0.08, metalness: 0.18,
  });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fff8e1', emissive: '#ffe9a8', emissiveIntensity: 3.1 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#ff4d6d', emissive: '#e11d48', emissiveIntensity: 2.5 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.88, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#c8d0dc', roughness: 0.24, metalness: 0.88 });

  const geos: THREE.BufferGeometry[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => (geos.push(g), g);

  const lower = new THREE.Mesh(tg(new THREE.BoxGeometry(s.lowerW, s.lowerH, s.lowerL)), bodyMat);
  lower.position.y = s.lowerY;
  lower.castShadow = true;
  group.add(lower);

  if (s.hoodL > 0.1) {
    const hood = new THREE.Mesh(tg(new THREE.BoxGeometry(s.lowerW - 0.1, s.hoodH, s.hoodL)), bodyMat);
    hood.position.set(0, s.lowerY + s.lowerH * 0.5 + s.hoodH * 0.4, s.hoodZ);
    group.add(hood);
  }

  const roof = new THREE.Mesh(tg(new THREE.BoxGeometry(s.roofW, 0.08, s.roofL)), bodyMat);
  roof.position.set(0, s.roofY, s.roofZ);
  roof.castShadow = true;
  group.add(roof);

  const pillarBaseY = s.lowerY + s.lowerH * 0.5;
  const pillarH = Math.max(0.45, s.roofY - pillarBaseY);
  const px = s.roofW * 0.46;
  const aPGeo = tg(new THREE.BoxGeometry(0.06, pillarH * 1.08, 0.07));
  const cPGeo = tg(new THREE.BoxGeometry(0.07, pillarH * 1.05, 0.09));
  for (const sx of [-px, px]) {
    const aP = new THREE.Mesh(aPGeo, trimMat);
    aP.position.set(sx, pillarBaseY + pillarH * 0.5, s.roofZ + s.roofL * 0.54);
    aP.rotation.x = -0.34;
    const cP = new THREE.Mesh(cPGeo, trimMat);
    cP.position.set(sx, pillarBaseY + pillarH * 0.5, s.roofZ - s.roofL * 0.5);
    cP.rotation.x = 0.28;
    group.add(aP, cP);
  }

  const windshield = new THREE.Mesh(tg(new THREE.PlaneGeometry(s.roofW - 0.06, pillarH * 1.02)), glassMat);
  windshield.position.set(0, pillarBaseY + pillarH * 0.5, s.roofZ + s.roofL * 0.56);
  windshield.rotation.x = -0.34;
  group.add(windshield);

  const hlGeo = tg(new THREE.BoxGeometry(0.32, 0.12, 0.06));
  const tlGeo = tg(new THREE.BoxGeometry(0.36, 0.11, 0.06));
  for (const sx of [-s.lowerW * 0.34, s.lowerW * 0.34]) {
    const hl = new THREE.Mesh(hlGeo, headMat);
    hl.position.set(sx, s.lowerY + 0.06, s.lowerL * 0.5 + 0.01);
    const tl = new THREE.Mesh(tlGeo, tailMat);
    tl.position.set(sx, s.lowerY + 0.1, -s.lowerL * 0.5 - 0.01);
    group.add(hl, tl);
  }

  const dash = new THREE.Mesh(tg(new THREE.BoxGeometry(s.roofW, 0.22, 0.38)), trimMat);
  dash.position.set(0, pillarBaseY + 0.02, s.roofZ + s.roofL * 0.5);
  const steer = new THREE.Mesh(tg(new THREE.TorusGeometry(0.15, 0.024, 8, 16)), trimMat);
  steer.position.set(-0.36, pillarBaseY + 0.1, s.roofZ + s.roofL * 0.35);
  steer.rotation.x = -0.45;
  group.add(dash, steer);

  const wheels: THREE.Mesh[] = [];
  const tireGeo = tg(new THREE.CylinderGeometry(s.wheelR, s.wheelR, 0.24, 16));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = tg(new THREE.CylinderGeometry(s.wheelR * 0.62, s.wheelR * 0.62, 0.26, 12));
  rimGeo.rotateZ(Math.PI / 2);
  for (const [wx, wz] of [[-s.wheelX, s.wheelZ], [s.wheelX, s.wheelZ], [-s.wheelX, -s.wheelZ], [s.wheelX, -s.wheelZ]] as const) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, s.wheelR, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    group.add(tire);
    wheels.push(tire);
  }

  const seatAnchor = new THREE.Group();
  seatAnchor.position.set(-0.36, s.seatY, s.seatZ);
  const passengerAnchor = new THREE.Group();
  passengerAnchor.position.set(0.36, s.seatY, s.seatZ);
  group.add(seatAnchor, passengerAnchor);

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    [bodyMat, trimMat, glassMat, headMat, tailMat, tireMat, rimMat].forEach((m) => m.dispose());
  };

  return {
    group,
    bodyMat,
    wheels,
    seatAnchor,
    passengerAnchor,
    doorAnchorX: -(s.lowerW * 0.5 + 0.015),
    doorAnchorY: s.lowerY,
    dispose,
  };
}
