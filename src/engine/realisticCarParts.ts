import * as THREE from 'three';
import type { ModelRig } from '../objects/types.ts';
import { mat, shadow } from '../objects/shared.ts';

let cachedCarbonTex: THREE.CanvasTexture | null = null;
let cachedHoneycombTex: THREE.CanvasTexture | null = null;
const plateTexCache = new Map<string, THREE.CanvasTexture>();

export function getCarbonTexture(): THREE.CanvasTexture {
  if (cachedCarbonTex) return cachedCarbonTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#11161d';
    ctx.fillRect(0, 0, size, size);
    const step = 8;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const shift = ((x + y) / step) % 2 === 0;
        ctx.fillStyle = shift ? '#232c37' : '#151b23';
        ctx.fillRect(x, y, step - 1, step - 1);
        ctx.fillStyle = shift ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.22)';
        ctx.fillRect(x, y, step - 1, 2);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedCarbonTex = tex;
  return tex;
}

export function getHoneycombTexture(): THREE.CanvasTexture {
  if (cachedHoneycombTex) return cachedHoneycombTex;
  const size = 64;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#090c10';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#2c3440';
    ctx.lineWidth = 2;
    const r = 8;
    const h = Math.sqrt(3) * r;
    for (let row = -1; row < 6; row++) {
      for (let col = -1; col < 6; col++) {
        const cx = col * r * 1.5;
        const cy = row * h + (col % 2 === 0 ? 0 : h / 2);
        ctx.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (Math.PI / 3) * k;
          const px = cx + Math.cos(a) * (r - 1);
          const py = cy + Math.sin(a) * (r - 1);
          if (k === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedHoneycombTex = tex;
  return tex;
}

export function getLicensePlateTexture(
  text: string,
  bg = '#f8fafc',
  fg = '#0f172a',
  stripe = '#2563eb',
): THREE.CanvasTexture {
  const key = `${text}|${bg}|${fg}|${stripe}`;
  const cached = plateTexCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = stripe;
    ctx.fillRect(0, 0, 28, 64);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 60);
    ctx.fillStyle = fg;
    ctx.font = '800 32px "Inter", "Arial Black", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 142, 34);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  plateTexCache.set(key, tex);
  return tex;
}

/**
 * Extrudes a 2D side-view silhouette where X = forward (+Z_world = -X_shape) and Y = height.
 * Automatically centers along world X and applies smooth automotive edge bevels.
 */
export function buildProfileExtrude(
  points: ReadonlyArray<readonly [number, number]>,
  totalWidth: number,
  bevelThickness = 0.06,
  bevelSize = 0.05,
  bevelSegments = 3,
): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();

  const innerDepth = Math.max(0.05, totalWidth - bevelThickness * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: innerDepth,
    bevelEnabled: bevelThickness > 0 && bevelSize > 0,
    bevelThickness,
    bevelSize,
    bevelSegments,
    curveSegments: 8,
  });
  // Center along local extrusion Z, then rotate +90deg around Y so +shapeX -> -worldZ (front)
  geo.translate(0, 0, -innerDepth / 2);
  geo.rotateY(Math.PI / 2);
  geo.computeVertexNormals();
  return geo;
}

export interface ProWheelOptions {
  xOffset: number;
  yCenter: number;
  zPos: number;
  radius: number;
  width: number;
  steerable: boolean;
  spokeCount?: number;
  spokeStyle?: 'y_spoke' | 'twin_spoke' | 'beadlock';
  rimColor?: string;
  caliperColor?: string;
  knobby?: boolean;
  centerLockColor?: string;
}

const wheelMatCache = new Map<string, THREE.MeshStandardMaterial>();
function getCachedWheelMat(
  key: string,
  color: string,
  roughness: number,
  metalness: number,
): THREE.MeshStandardMaterial {
  const cached = wheelMatCache.get(key);
  if (cached) return cached;
  const m = mat(color, roughness, metalness);
  wheelMatCache.set(key, m);
  return m;
}

/**
 * High-detail wheel assembly with sculpted tire shoulder, alloy spokes, vented brake rotor,
 * and a stationary painted brake caliper mounted inside the steer pivot (never spins with wheel).
 */
export function addProWheelPair(
  rig: ModelRig,
  parent: THREE.Object3D,
  opts: ProWheelOptions,
): void {
  const {
    xOffset,
    yCenter,
    zPos,
    radius,
    width,
    steerable,
    spokeCount = 10,
    spokeStyle = 'y_spoke',
    rimColor = '#1e242c',
    caliperColor = '#ef4444',
    knobby = false,
    centerLockColor = '#dc2626',
  } = opts;

  const tireMat = getCachedWheelMat('tire', '#171a1f', 0.9, 0.04);
  const treadMat = getCachedWheelMat('tread', '#111418', 0.96, 0.02);
  const barrelMat = getCachedWheelMat('barrel', '#0e1217', 0.55, 0.5);
  const rimMat = getCachedWheelMat(`rim:${rimColor}`, rimColor, 0.24, 0.86);
  const rotorMat = getCachedWheelMat('rotor', '#64748b', 0.34, 0.88);
  const caliperMat = getCachedWheelMat(`cal:${caliperColor}`, caliperColor, 0.26, 0.22);
  const lockMat = getCachedWheelMat(`lock:${centerLockColor}`, centerLockColor, 0.26, 0.8);
  const boltMat = getCachedWheelMat('bolt', '#cbd5e1', 0.25, 0.9);

  const rimR = radius * (knobby ? 0.52 : 0.68);
  const outerFaceSign = 1;

  // Shared per-pair geometries (disposed safely or reused across left & right wheel)
  const tireGeo = new THREE.CylinderGeometry(radius, radius, width * 0.94, 16);
  tireGeo.rotateZ(Math.PI / 2);
  const shoulderGeo = new THREE.TorusGeometry(radius * 0.84, radius * 0.16, 6, 16);
  shoulderGeo.rotateY(Math.PI / 2);
  const barrelGeo = new THREE.CylinderGeometry(rimR * 0.96, rimR * 0.96, width * 0.84, 14);
  barrelGeo.rotateZ(Math.PI / 2);
  const outerLipGeo = new THREE.TorusGeometry(rimR, radius * (knobby ? 0.065 : 0.045), 6, 16);
  outerLipGeo.rotateY(Math.PI / 2);
  const rotorGeo = new THREE.CylinderGeometry(rimR * 0.72, rimR * 0.72, 0.04, 12);
  rotorGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(rimR * 0.22, rimR * 0.24, 0.07, 10);
  hubGeo.rotateZ(Math.PI / 2);
  const nutGeo = new THREE.CylinderGeometry(rimR * 0.11, rimR * 0.12, 0.09, 6);
  nutGeo.rotateZ(Math.PI / 2);
  const caliperGeo = new THREE.BoxGeometry(width * 0.28, radius * 0.42, radius * 0.24);
  const lugGeo = knobby ? new THREE.BoxGeometry(width * 0.38, 0.045, radius * 0.22) : null;
  const boltGeo = spokeStyle === 'beadlock' ? new THREE.CylinderGeometry(0.018, 0.018, 0.03, 5) : null;
  if (boltGeo) boltGeo.rotateZ(Math.PI / 2);
  const spokeW = spokeStyle === 'y_spoke' ? rimR * 0.09 : spokeStyle === 'twin_spoke' ? rimR * 0.11 : rimR * 0.2;
  const spokeGeo = new THREE.BoxGeometry(0.045, rimR * 0.94, spokeW);

  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * xOffset, yCenter, zPos);

    // Stationary brake caliper inside the steer pivot (realistic!)
    const caliper = new THREE.Mesh(caliperGeo, caliperMat);
    caliper.position.set(
      side * (width * 0.08),
      radius * 0.08,
      zPos < 0 ? radius * 0.34 : -radius * 0.34,
    );
    pivot.add(caliper);

    const spinGroup = new THREE.Group();

    // Main tire carcass (only mesh casting shadow per wheel for high FPS)
    const tire = shadow(new THREE.Mesh(tireGeo, tireMat), true, true);
    spinGroup.add(tire);

    // Rounded tire sidewalls / shoulders
    for (const sx of [-1, 1]) {
      const sh = new THREE.Mesh(shoulderGeo, tireMat);
      sh.position.x = sx * (width * 0.36);
      sh.scale.set(0.72, 1, 1);
      spinGroup.add(sh);
    }

    // Deep off-road knobby tread lugs
    if (knobby && lugGeo) {
      const lugCount = 12;
      for (let i = 0; i < lugCount; i++) {
        const a = (i / lugCount) * Math.PI * 2;
        const rowShift = i % 2 === 0 ? -width * 0.24 : width * 0.24;
        const lug = new THREE.Mesh(lugGeo, treadMat);
        lug.position.set(rowShift, Math.cos(a) * (radius - 0.01), Math.sin(a) * (radius - 0.01));
        lug.rotation.x = -a;
        spinGroup.add(lug);
      }
    }

    // Dark recessed inner barrel
    spinGroup.add(new THREE.Mesh(barrelGeo, barrelMat));

    // Outer metallic rim lip
    const outerLip = new THREE.Mesh(outerLipGeo, rimMat);
    outerLip.position.x = side * outerFaceSign * (width * 0.44);
    spinGroup.add(outerLip);

    // Beadlock bolts around off-road wheel rim
    if (spokeStyle === 'beadlock' && boltGeo) {
      for (let b = 0; b < 8; b++) {
        const a = (b / 8) * Math.PI * 2;
        const bolt = new THREE.Mesh(boltGeo, boltMat);
        bolt.position.set(
          side * (width * 0.47),
          Math.cos(a) * (rimR * 0.99),
          Math.sin(a) * (rimR * 0.99),
        );
        spinGroup.add(bolt);
      }
    }

    // Vented brake disc rotor behind spokes
    const rotor = new THREE.Mesh(rotorGeo, rotorMat);
    rotor.position.x = side * (width * 0.16);
    spinGroup.add(rotor);

    // Alloy spokes
    const hubX = side * (width * 0.41);
    if (spokeStyle === 'y_spoke') {
      const pairs = Math.max(4, Math.min(5, Math.floor(spokeCount / 2)));
      for (let i = 0; i < pairs; i++) {
        const baseA = (i / pairs) * Math.PI * 2;
        for (const sgn of [-1, 1]) {
          const sp = new THREE.Mesh(spokeGeo, rimMat);
          const a = baseA + sgn * 0.16;
          sp.position.set(hubX, Math.cos(a) * (rimR * 0.48), Math.sin(a) * (rimR * 0.48));
          sp.rotation.x = -(a + sgn * 0.11);
          spinGroup.add(sp);
        }
      }
    } else {
      const cnt = Math.min(8, spokeCount);
      for (let i = 0; i < cnt; i++) {
        const a = (i / cnt) * Math.PI * 2;
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.position.set(hubX, Math.cos(a) * (rimR * 0.47), Math.sin(a) * (rimR * 0.47));
        sp.rotation.x = -a;
        spinGroup.add(sp);
      }
    }

    // Center cap / center-lock nut
    const hub = new THREE.Mesh(hubGeo, rimMat);
    hub.position.x = hubX;
    spinGroup.add(hub);

    const centerNut = new THREE.Mesh(nutGeo, lockMat);
    centerNut.position.x = side * (width * 0.43);
    spinGroup.add(centerNut);

    pivot.add(spinGroup);
    parent.add(pivot);
    rig.wheels.push(spinGroup);
    if (steerable) rig.frontSteerPivots.push(pivot);
  }
}

export function addWingMirror(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  shellMat: THREE.Material,
  darkMat: THREE.Material,
  scale = 1,
): void {
  const glassMat = mat('#cbd5e1', 0.08, 0.95);
  for (const side of [-1, 1]) {
    const g = new THREE.Group();
    g.position.set(side * x, y, z);

    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.14 * scale, 0.055 * scale, 0.06 * scale), darkMat);
    stalk.position.set(side * 0.06 * scale, -0.02 * scale, 0);
    stalk.rotation.z = side * 0.25;
    g.add(stalk);

    const shell = shadow(
      new THREE.Mesh(new THREE.BoxGeometry(0.2 * scale, 0.11 * scale, 0.13 * scale), shellMat),
    );
    shell.position.set(side * 0.15 * scale, 0.02 * scale, 0);
    g.add(shell);

    const face = new THREE.Mesh(new THREE.PlaneGeometry(0.16 * scale, 0.08 * scale), glassMat);
    face.position.set(side * 0.15 * scale, 0.02 * scale, 0.068 * scale);
    g.add(face);

    parent.add(g);
  }
}

export function addExhaustTip(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  length: number,
  outerMat: THREE.Material,
  rotY = 0,
): void {
  const group = new THREE.Group();
  group.position.set(x, y, z);
  group.rotation.y = rotY;

  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.04, length, 14, 1, true),
    outerMat,
  );
  pipe.rotation.x = Math.PI / 2;
  group.add(pipe);

  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, radius * 0.14, 8, 16),
    outerMat,
  );
  rim.position.z = length * 0.48;
  group.add(rim);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(radius * 0.86, 12),
    mat('#07090d', 0.9, 0.1),
  );
  bore.position.z = length * 0.46;
  group.add(bore);

  parent.add(group);
}

export function addBadgePlate(
  parent: THREE.Object3D,
  text: string,
  w: number,
  h: number,
  pos: THREE.Vector3,
  rotY: number,
  bg = '#f8fafc',
  fg = '#0f172a',
  stripe = '#2563eb',
): void {
  const tex = getLicensePlateTexture(text, bg, fg, stripe);
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.15 }),
  );
  mesh.position.copy(pos);
  mesh.rotation.y = rotY;
  parent.add(mesh);
}

export function addFlareArch(
  parent: THREE.Object3D,
  x: number,
  y: number,
  z: number,
  radius: number,
  thickness: number,
  width: number,
  archMat: THREE.Material,
  boxy = false,
): void {
  if (boxy) {
    // Squared-off iconic G-Class flare arch
    const top = shadow(new THREE.Mesh(new THREE.BoxGeometry(width, thickness, radius * 1.72), archMat));
    top.position.set(x, y + radius + thickness * 0.35, z);
    parent.add(top);
    for (const sz of [-1, 1]) {
      const leg = shadow(new THREE.Mesh(new THREE.BoxGeometry(width, radius * 0.96, thickness * 1.25), archMat));
      leg.position.set(x, y + radius * 0.48, z + sz * radius * 0.92);
      leg.rotation.x = sz * 0.14;
      parent.add(leg);
    }
    return;
  }
  const archGeo = new THREE.TorusGeometry(radius + thickness * 0.3, thickness * 0.58, 8, 18, Math.PI * 1.06);
  archGeo.rotateY(Math.PI / 2);
  const arch = shadow(new THREE.Mesh(archGeo, archMat));
  arch.position.set(x, y, z);
  arch.rotation.x = -0.09;
  arch.scale.set(width / Math.max(0.05, thickness), 1, 1);
  parent.add(arch);
}

export function addWipers(
  parent: THREE.Object3D,
  y: number,
  z: number,
  span: number,
  tiltX: number,
  darkMat: THREE.Material,
): void {
  for (const s of [-0.26, 0.24]) {
    const g = new THREE.Group();
    g.position.set(s * span, y, z);
    g.rotation.x = tiltX;
    const blade = new THREE.Mesh(new THREE.BoxGeometry(span * 0.4, 0.025, 0.03), darkMat);
    blade.position.set(span * 0.14, 0.015, -0.015);
    blade.rotation.z = -0.14;
    g.add(blade);
    parent.add(g);
  }
}

export function addGrilleBars(
  parent: THREE.Object3D,
  width: number,
  height: number,
  y: number,
  z: number,
  rows: number,
  frameMat: THREE.Material,
  barMat: THREE.Material,
  backMat?: THREE.Material,
): void {
  const frame = shadow(new THREE.Mesh(new THREE.BoxGeometry(width + 0.08, height + 0.08, 0.06), frameMat));
  frame.position.set(0, y, z);
  parent.add(frame);
  if (backMat) {
    const back = new THREE.Mesh(new THREE.PlaneGeometry(width, height), backMat);
    back.position.set(0, y, z - 0.034);
    back.rotation.y = Math.PI;
    parent.add(back);
  }
  const step = height / Math.max(1, rows + 1);
  for (let i = 1; i <= rows; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(width * 0.96, Math.min(0.045, step * 0.38), 0.04), barMat);
    bar.position.set(0, y - height / 2 + i * step, z - 0.032);
    parent.add(bar);
  }
}

export function addProEmergencyLightbar(
  rig: ModelRig,
  parent: THREE.Object3D,
  y: number,
  z: number,
  width = 1.48,
): void {
  const baseMat = mat('#111827', 0.45, 0.6);
  const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(width * 0.88, 0.055, 0.24), baseMat));
  foot.position.set(0, y, z);
  parent.add(foot);

  for (const sx of [-1, 1]) {
    const mount = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.22), baseMat);
    mount.position.set(sx * width * 0.36, y - 0.035, z);
    parent.add(mount);
  }

  const centerCap = new THREE.Mesh(new THREE.BoxGeometry(width * 0.16, 0.12, 0.3), mat('#e2e8f0', 0.25, 0.72));
  centerCap.position.set(0, y + 0.06, z);
  parent.add(centerCap);

  const redMat = mat('#dc2626', 0.15, 0.1, {
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 1.5,
  });
  const blueMat = mat('#2563eb', 0.15, 0.1, {
    emissive: new THREE.Color('#3b82f6'),
    emissiveIntensity: 0.45,
  });

  const redPod = new THREE.Mesh(new THREE.BoxGeometry(width * 0.38, 0.11, 0.26), redMat);
  redPod.position.set(-width * 0.27, y + 0.06, z);
  parent.add(redPod);

  const bluePod = new THREE.Mesh(new THREE.BoxGeometry(width * 0.38, 0.11, 0.26), blueMat);
  bluePod.position.set(width * 0.27, y + 0.06, z);
  parent.add(bluePod);

  // Subtle white takedown LED strip across the front center
  const takedown = new THREE.Mesh(
    new THREE.BoxGeometry(width * 0.2, 0.055, 0.04),
    mat('#f8fafc', 0.15, 0.1, { emissive: new THREE.Color('#fef9c3'), emissiveIntensity: 0.8 }),
  );
  takedown.position.set(0, y + 0.06, z - 0.16);
  parent.add(takedown);

  if (!rig.sirenRedMeshes) rig.sirenRedMeshes = [];
  if (!rig.sirenBlueMeshes) rig.sirenBlueMeshes = [];
  rig.sirenRedMeshes.push(redPod);
  rig.sirenBlueMeshes.push(bluePod);
}

/**
 * Adds a sleek LED front & rear lighting cluster cleanly pushed outside beveled faces,
 * wiring headlights, taillights, turn signals, and reverse lamps into rig arrays.
 */
export function addProLightCluster(
  rig: ModelRig,
  parent: THREE.Object3D,
  opts: {
    frontX: number;
    frontY: number;
    frontZ: number;
    frontW?: number;
    frontH?: number;
    rearX: number;
    rearY: number;
    rearZ: number;
    rearW?: number;
    rearH?: number;
    fullRearBar?: boolean;
  },
): void {
  const {
    frontX,
    frontY,
    frontZ,
    frontW = 0.38,
    frontH = 0.12,
    rearX,
    rearY,
    rearZ,
    rearW = 0.42,
    rearH = 0.13,
    fullRearBar = false,
  } = opts;

  const headMat = mat('#fffbe6', 0.16, 0.1, {
    emissive: new THREE.Color('#fff4cc'),
    emissiveIntensity: 0.35,
  });
  const tailMat = mat('#991b1b', 0.2, 0.08, {
    emissive: new THREE.Color('#ef4444'),
    emissiveIntensity: 0.45,
  });
  const housingMat = mat('#0f172a', 0.4, 0.5);

  if (fullRearBar) {
    const barHousing = new THREE.Mesh(
      new THREE.BoxGeometry(rearX * 2 + rearW * 0.6, rearH * 0.85, 0.06),
      housingMat,
    );
    barHousing.position.set(0, rearY, rearZ - 0.015);
    parent.add(barHousing);
    const bar = new THREE.Mesh(
      new THREE.BoxGeometry(rearX * 2, rearH * 0.42, 0.05),
      tailMat.clone(),
    );
    bar.position.set(0, rearY, rearZ + 0.015);
    parent.add(bar);
    rig.taillightMeshes.push(bar);
  }

  for (const s of [-1, 1]) {
    // Front headlamp bezel + projector LED
    const fBezel = new THREE.Mesh(new THREE.BoxGeometry(frontW + 0.08, frontH + 0.06, 0.06), housingMat);
    fBezel.position.set(s * frontX, frontY, frontZ + 0.02);
    parent.add(fBezel);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(frontW, frontH, 0.05), headMat.clone());
    hl.position.set(s * frontX, frontY, frontZ - 0.015);
    parent.add(hl);
    rig.headlightMeshes.push(hl);

    // Rear taillight bezel + LED module
    const rBezel = new THREE.Mesh(new THREE.BoxGeometry(rearW + 0.08, rearH + 0.06, 0.06), housingMat);
    rBezel.position.set(s * rearX, rearY, rearZ - 0.02);
    parent.add(rBezel);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(rearW, rearH, 0.05), tailMat.clone());
    tl.position.set(s * rearX, rearY, rearZ + 0.015);
    parent.add(tl);
    rig.taillightMeshes.push(tl);

    // Amber turn signals (front outer + rear outer)
    const sigMat = mat('#d97706', 0.25, 0.05, {
      emissive: new THREE.Color('#f59e0b'),
      emissiveIntensity: 0,
    });
    const sf = new THREE.Mesh(new THREE.BoxGeometry(frontW * 0.36, frontH * 0.55, 0.055), sigMat);
    sf.position.set(s * (frontX + frontW * 0.42), frontY - frontH * 0.15, frontZ - 0.02);
    parent.add(sf);

    const sr = new THREE.Mesh(new THREE.BoxGeometry(rearW * 0.32, rearH * 0.52, 0.055), sigMat);
    sr.position.set(s * (rearX + rearW * 0.4), rearY + rearH * 0.12, rearZ + 0.02);
    parent.add(sr);

    if (s < 0) rig.leftSignalMeshes.push(sf, sr);
    else rig.rightSignalMeshes.push(sf, sr);

    // White reverse lamp
    const revMat = mat('#e2e8f0', 0.2, 0.08, {
      emissive: new THREE.Color('#f8fafc'),
      emissiveIntensity: 0,
    });
    const rev = new THREE.Mesh(new THREE.BoxGeometry(rearW * 0.28, rearH * 0.42, 0.055), revMat);
    rev.position.set(s * (rearX - rearW * 0.36), rearY - rearH * 0.22, rearZ + 0.02);
    parent.add(rev);
    if (!rig.reverseLightMeshes) rig.reverseLightMeshes = [];
    rig.reverseLightMeshes.push(rev);
  }
}

