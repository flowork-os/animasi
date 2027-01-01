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
  openTop?: boolean;
}

/**
 * Realistic multi-part open-cabin PBR vehicle builder:
 * floor pan + sculpted front/rear decks + side doors up to beltline + bucket seats
 * + open side windows & clear windshield so seated actors show torso/shoulders/head
 * cleanly while feet remain enclosed inside the cabin footwell.
 */
export function buildVehicleFromSpec(initialColor: string, s: VehicleShellSpec): VClipVehicleRef {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: initialColor, roughness: 0.2, metalness: 0.72 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#11151b', roughness: 0.55, metalness: 0.35 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: '#d8dee9', roughness: 0.16, metalness: 0.92 });
  const interiorMat = new THREE.MeshStandardMaterial({ color: '#1f232c', roughness: 0.85, metalness: 0.05 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#b8d4ee', transparent: true, opacity: 0.18, roughness: 0.06, metalness: 0.14, side: THREE.DoubleSide,
  });
  const headMat = new THREE.MeshStandardMaterial({ color: '#fffbeb', emissive: '#fef3c7', emissiveIntensity: 3.4 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#fb7185', emissive: '#e11d48', emissiveIntensity: 2.6 });
  const tireMat = new THREE.MeshStandardMaterial({ color: '#14171b', roughness: 0.88, metalness: 0.04 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.22, metalness: 0.9 });
  const caliperMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.35, metalness: 0.45 });
  const screenMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 1.5 });

  const geos: THREE.BufferGeometry[] = [];
  const tg = <T extends THREE.BufferGeometry>(g: T): T => (geos.push(g), g);
  const addBox = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material, rx = 0, cast = false) => {
    const m = new THREE.Mesh(tg(new THREE.BoxGeometry(w, h, d)), mat);
    m.position.set(x, y, z); m.rotation.x = rx; m.castShadow = cast; group.add(m); return m;
  };

  const effSeatY = s.openTop ? s.seatY : Math.max(0.42, s.seatY - 0.1);
  const effRoofY = s.openTop ? s.roofY : Math.max(s.roofY, effSeatY + 1.24);
  const beltY = s.lowerY + s.lowerH * 0.5;
  const floorTopY = Math.max(0.28, s.wheelR * 0.82);
  const cabinFrontZ = s.roofZ + s.roofL * 0.52;
  const cabinRearZ = s.roofZ - s.roofL * 0.52;
  const frontEndZ = s.lowerL * 0.5;
  const rearEndZ = -s.lowerL * 0.5;

  // 1) Solid underbody floor pan (encloses feet completely from below)
  addBox(s.lowerW - 0.08, 0.14, s.lowerL - 0.18, 0, floorTopY - 0.07, 0, trimMat, 0, true);

  // 2) Front engine bay & sculpted sloping hood (+Z)
  const frontLen = Math.max(0.55, frontEndZ - cabinFrontZ);
  addBox(s.lowerW, beltY - floorTopY, frontLen, 0, (beltY + floorTopY) * 0.5, cabinFrontZ + frontLen * 0.5, bodyMat, 0, true);
  if (s.hoodL > 0.1) addBox(s.lowerW - 0.12, s.hoodH, frontLen - 0.08, 0, beltY + s.hoodH * 0.25, cabinFrontZ + frontLen * 0.48, bodyMat, 0.06, true);

  // 3) Rear trunk / cargo deck (-Z)
  const rearLen = Math.max(0.42, cabinRearZ - rearEndZ);
  addBox(s.lowerW, beltY - floorTopY + 0.05, rearLen, 0, (beltY + floorTopY + 0.05) * 0.5, rearEndZ + rearLen * 0.5, bodyMat, 0, true);

  // 4) Hollow open cabin side doors (left & right walls up to beltline ONLY)
  const doorLen = Math.max(1.2, cabinFrontZ - cabinRearZ + 0.1);
  const doorH = beltY - floorTopY;
  const doorZ = (cabinFrontZ + cabinRearZ) * 0.5;
  const doorX = s.lowerW * 0.5 - 0.055;
  for (const side of [-1, 1] as const) {
    addBox(0.11, doorH, doorLen, side * doorX, floorTopY + doorH * 0.5, doorZ, bodyMat, 0, true);
    // Beltline chrome trim + side wing mirror + door handle
    addBox(0.03, 0.035, doorLen + 0.04, side * (s.lowerW * 0.5 + 0.01), beltY - 0.02, doorZ, chromeMat);
    addBox(0.18, 0.1, 0.14, side * (s.lowerW * 0.5 + 0.1), beltY + 0.06, cabinFrontZ - 0.18, bodyMat);
    addBox(0.04, 0.03, 0.18, side * (s.lowerW * 0.5 + 0.02), beltY - 0.12, doorZ - 0.15, chromeMat);
    // Sculpted wheel fender flares
    for (const wz of [s.wheelZ, -s.wheelZ]) {
      addBox(0.1, 0.06, s.wheelR * 2.05, side * (s.lowerW * 0.5 + 0.025), s.wheelR * 1.98, wz, trimMat);
    }
  }

  // 5) Front & rear bumpers, chrome grille, LED headlights, DRL, taillight bar, exhaust tips
  addBox(s.lowerW + 0.04, 0.18, 0.18, 0, floorTopY + 0.06, frontEndZ + 0.02, trimMat);
  addBox(s.lowerW + 0.04, 0.18, 0.18, 0, floorTopY + 0.08, rearEndZ - 0.02, trimMat);
  addBox(s.lowerW * 0.52, 0.2, 0.05, 0, floorTopY + 0.28, frontEndZ + 0.02, trimMat);
  for (let i = 0; i < 3; i++) addBox(s.lowerW * 0.48, 0.018, 0.06, 0, floorTopY + 0.22 + i * 0.06, frontEndZ + 0.026, chromeMat);
  addBox(s.lowerW * 0.88, 0.055, 0.04, 0, beltY - 0.05, rearEndZ - 0.018, tailMat);
  for (const side of [-1, 1] as const) {
    addBox(0.38, 0.11, 0.06, side * s.lowerW * 0.34, beltY - 0.12, frontEndZ + 0.018, headMat);
    addBox(0.4, 0.028, 0.065, side * s.lowerW * 0.34, beltY - 0.055, frontEndZ + 0.022, chromeMat);
    addBox(0.38, 0.1, 0.06, side * s.lowerW * 0.34, beltY - 0.05, rearEndZ - 0.022, tailMat);
    const ex = new THREE.Mesh(tg(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 10)), chromeMat);
    ex.rotation.x = Math.PI / 2; ex.position.set(side * s.lowerW * 0.32, floorTopY + 0.06, rearEndZ - 0.08); group.add(ex);
  }

  // 6) Roof panel with subtle recessed sunroof + slim A/B/C pillars + clear windshield & rear glass
  const pillarH = Math.max(0.64, effRoofY - beltY);
  const px = s.roofW * 0.48;
  for (const side of [-1, 1] as const) {
    // Slim A-pillars (windshield); skip B/C pillars when openTop (convertible)
    addBox(0.055, pillarH * 1.12, 0.065, side * px, beltY + pillarH * 0.48, cabinFrontZ + 0.06, trimMat, -0.44);
    if (!s.openTop) {
      addBox(0.045, pillarH * 1.0, 0.075, side * px, beltY + pillarH * 0.48, s.seatZ - 0.14, trimMat, 0);
      addBox(0.065, pillarH * 1.06, 0.1, side * px, beltY + pillarH * 0.48, cabinRearZ + 0.05, trimMat, 0.34);
    }
  }
  if (!s.openTop) {
    // Solid crowned body-colored roof shell with dark edge trim, tinted sunroof, & shark-fin antenna
    addBox(s.roofW + 0.04, 0.065, s.roofL, 0, effRoofY, s.roofZ, bodyMat, 0, true);
    addBox(s.roofW - 0.14, 0.04, s.roofL - 0.22, 0, effRoofY + 0.042, s.roofZ, bodyMat, 0, true);
    addBox(s.roofW + 0.06, 0.025, s.roofL + 0.02, 0, effRoofY - 0.032, s.roofZ, trimMat);
    const sunroof = new THREE.Mesh(tg(new THREE.BoxGeometry(s.roofW * 0.62, 0.018, Math.max(0.42, s.roofL * 0.46))), glassMat);
    sunroof.position.set(0, effRoofY + 0.066, s.roofZ + 0.04); group.add(sunroof);
    addBox(0.05, 0.08, 0.16, 0, effRoofY + 0.09, cabinRearZ + 0.24, bodyMat, 0.28);
  } else {
    // Open-top windshield header bar & twin slim chrome roll hoops
    addBox(s.roofW + 0.02, 0.05, 0.06, 0, beltY + pillarH * 0.94, cabinFrontZ - 0.12, chromeMat);
    addBox(s.roofW * 0.72, 0.05, 0.12, 0, beltY + 0.36, cabinRearZ + 0.2, chromeMat);
  }

  const windshield = new THREE.Mesh(tg(new THREE.PlaneGeometry(s.roofW - 0.06, pillarH * 1.08)), glassMat);
  windshield.position.set(0, beltY + pillarH * 0.48, cabinFrontZ + 0.08);
  windshield.rotation.x = -0.44;
  group.add(windshield);
  if (!s.openTop) {
    const rearGlass = new THREE.Mesh(tg(new THREE.PlaneGeometry(s.roofW - 0.08, pillarH * 1.02)), glassMat);
    rearGlass.position.set(0, beltY + pillarH * 0.48, cabinRearZ + 0.03);
    rearGlass.rotation.x = 0.34;
    group.add(rearGlass);
  }

  // 7) Detailed interior: full firewall cowl, taller knee-bolster dashboard, gauges, bucket seats, console, steering wheel
  addBox(s.lowerW - 0.14, beltY - floorTopY + 0.14, 0.34, 0, (beltY + floorTopY) * 0.5 + 0.05, cabinFrontZ - 0.1, trimMat);
  addBox(s.lowerW - 0.18, 0.28, 0.54, 0, beltY + 0.02, cabinFrontZ - 0.28, trimMat);
  addBox(0.4, 0.14, 0.04, 0, beltY + 0.14, cabinFrontZ - 0.4, screenMat);
  for (const sx of [-0.36, 0.36]) {
    addBox(0.48, 0.16, 0.5, sx, floorTopY + 0.24, s.seatZ + 0.06, interiorMat);
    addBox(0.46, 0.5, 0.12, sx, floorTopY + 0.52, s.seatZ - 0.18, interiorMat, -0.18);
    addBox(0.24, 0.18, 0.09, sx, floorTopY + 0.86, s.seatZ - 0.24, interiorMat);
  }
  addBox(0.22, 0.32, 0.96, 0, floorTopY + 0.28, s.seatZ + 0.24, interiorMat);
  const steer = new THREE.Mesh(tg(new THREE.TorusGeometry(0.145, 0.024, 8, 18)), trimMat);
  steer.position.set(-0.36, beltY + 0.18, s.seatZ + 0.36);
  steer.rotation.x = -0.38;
  group.add(steer);

  // 8) Wheels resting flush at y = 0 with 5-spoke metallic rims & red brake calipers
  const wheels: THREE.Mesh[] = [];
  const tireGeo = tg(new THREE.CylinderGeometry(s.wheelR, s.wheelR, 0.26, 20));
  tireGeo.rotateZ(Math.PI / 2);
  const rimGeo = tg(new THREE.CylinderGeometry(s.wheelR * 0.66, s.wheelR * 0.66, 0.28, 16));
  rimGeo.rotateZ(Math.PI / 2);
  const spokeGeo = tg(new THREE.BoxGeometry(0.29, s.wheelR * 1.18, 0.05));
  const hubGeo = tg(new THREE.CylinderGeometry(s.wheelR * 0.2, s.wheelR * 0.2, 0.3, 10));
  hubGeo.rotateZ(Math.PI / 2);
  const calGeo = tg(new THREE.BoxGeometry(0.14, s.wheelR * 0.34, s.wheelR * 0.24));

  for (const [wx, wz] of [[-s.wheelX, s.wheelZ], [s.wheelX, s.wheelZ], [-s.wheelX, -s.wheelZ], [s.wheelX, -s.wheelZ]] as const) {
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.position.set(wx, s.wheelR, wz);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    tire.add(rim);
    for (let sp = 0; sp < 3; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, trimMat);
      spoke.rotation.x = (sp * Math.PI) / 3;
      tire.add(spoke);
    }
    tire.add(new THREE.Mesh(hubGeo, chromeMat));
    const cal = new THREE.Mesh(calGeo, caliperMat);
    cal.position.set(wx + (wx > 0 ? -0.05 : 0.05), s.wheelR + 0.05, wz - 0.12);
    group.add(tire, cal);
    wheels.push(tire);
  }

  const seatAnchor = new THREE.Group();
  seatAnchor.position.set(-0.36, effSeatY, s.seatZ);
  const passengerAnchor = new THREE.Group();
  passengerAnchor.position.set(0.36, effSeatY, s.seatZ);
  group.add(seatAnchor, passengerAnchor);

  const dispose = () => {
    geos.forEach((g) => g.dispose());
    [bodyMat, trimMat, chromeMat, interiorMat, glassMat, headMat, tailMat, tireMat, rimMat, caliperMat, screenMat].forEach((m) => m.dispose());
  };

  return {
    group, bodyMat, wheels, seatAnchor, passengerAnchor,
    doorAnchorX: -(s.lowerW * 0.5 + 0.015), doorAnchorY: beltY - 0.22, dispose,
  };
}
