import * as THREE from 'three';
import type { ModelRig } from '../objects/types.ts';
import { mat, shadow } from '../objects/shared.ts';
import { buildProfileExtrude } from './realisticCarParts.ts';

// ---------------------------------------------------------------------------
// Cached Procedural PBR Armor, Track & Engine Grille Textures (Zero 404)
// ---------------------------------------------------------------------------

let cachedArmorBump: THREE.CanvasTexture | null = null;
let cachedArmorRough: THREE.CanvasTexture | null = null;
let cachedTrackTex: THREE.CanvasTexture | null = null;
let cachedTrackBump: THREE.CanvasTexture | null = null;
let cachedGrilleTex: THREE.CanvasTexture | null = null;

export function getTankArmorBumpTexture(): THREE.CanvasTexture {
  if (cachedArmorBump) return cachedArmorBump;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, size, size);

    // Subtle rolled steel armor anti-slip grain (deterministic pseudo-random)
    let seed = 1337;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    for (let i = 0; i < 4200; i++) {
      const x = Math.floor(rand() * size);
      const y = Math.floor(rand() * size);
      const v = 112 + Math.floor(rand() * 34);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }

    // Welded armor panel seams
    ctx.strokeStyle = '#3f3f46';
    ctx.lineWidth = 3;
    ctx.strokeRect(4, 4, size - 8, size - 8);
    ctx.beginPath();
    ctx.moveTo(0, size * 0.5);
    ctx.lineTo(size, size * 0.5);
    ctx.moveTo(size * 0.5, 0);
    ctx.lineTo(size * 0.5, size);
    ctx.stroke();

    // Raised weld beads beside seams
    ctx.strokeStyle = '#a1a1aa';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(7, 7, size - 14, size - 14);

    // Bolt / rivet rows along panel edges
    const drawRivets = (x0: number, y0: number, x1: number, y1: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0.5 : i / (count - 1);
        const rx = x0 + (x1 - x0) * t;
        const ry = y0 + (y1 - y0) * t;
        ctx.fillStyle = '#d4d4d8';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#52525b';
        ctx.beginPath();
        ctx.arc(rx + 0.8, ry + 0.8, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    drawRivets(16, 14, size - 16, 14, 7);
    drawRivets(16, size - 14, size - 16, size - 14, 7);
    drawRivets(14, 16, 14, size - 16, 7);
    drawRivets(size - 14, 16, size - 14, size - 16, 7);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedArmorBump = tex;
  return tex;
}

export function getTankArmorRoughnessTexture(): THREE.CanvasTexture {
  if (cachedArmorRough) return cachedArmorRough;
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b4b4b4'; // matte military paint base ~0.70 roughness
    ctx.fillRect(0, 0, size, size);
    let seed = 4207;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };
    // Subtle brushed oil/wear patches (smoother metal highlights)
    for (let i = 0; i < 90; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 24;
      const v = rand() > 0.45 ? 148 : 210;
      ctx.fillStyle = `rgba(${v},${v},${v},0.18)`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    // Darker wear along panel edges (slightly glossier rubbed steel)
    ctx.strokeStyle = 'rgba(105,105,105,0.45)';
    ctx.lineWidth = 5;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  cachedArmorRough = tex;
  return tex;
}

export function getTankTrackTexture(): { map: THREE.CanvasTexture; bumpMap: THREE.CanvasTexture } {
  if (cachedTrackTex && cachedTrackBump) {
    return { map: cachedTrackTex, bumpMap: cachedTrackBump };
  }
  const w = 128;
  const h = 128;
  const cMap = document.createElement('canvas');
  cMap.width = w;
  cMap.height = h;
  const ctxM = cMap.getContext('2d');

  const cBump = document.createElement('canvas');
  cBump.width = w;
  cBump.height = h;
  const ctxB = cBump.getContext('2d');

  if (ctxM && ctxB) {
    ctxM.fillStyle = '#1f2328';
    ctxM.fillRect(0, 0, w, h);
    ctxB.fillStyle = '#404040';
    ctxB.fillRect(0, 0, w, h);

    const rows = 4;
    const rowH = h / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      // Steel link plate
      ctxM.fillStyle = '#33383f';
      ctxM.fillRect(4, y + 3, w - 8, rowH - 6);
      ctxB.fillStyle = '#b0b0b0';
      ctxB.fillRect(4, y + 3, w - 8, rowH - 6);

      // Dual rubber track pads
      ctxM.fillStyle = '#111418';
      ctxM.fillRect(10, y + 7, w * 0.36, rowH - 14);
      ctxM.fillRect(w * 0.54, y + 7, w * 0.36, rowH - 14);
      ctxB.fillStyle = '#f2f2f2';
      ctxB.fillRect(10, y + 7, w * 0.36, rowH - 14);
      ctxB.fillRect(w * 0.54, y + 7, w * 0.36, rowH - 14);

      // Center steel pin hinge highlight
      ctxM.fillStyle = '#525862';
      ctxM.fillRect(0, y + rowH - 3, w, 3);
      ctxB.fillStyle = '#202020';
      ctxB.fillRect(0, y + rowH - 3, w, 3);
    }
  }
  const map = new THREE.CanvasTexture(cMap);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(1, 8);
  map.colorSpace = THREE.SRGBColorSpace;

  const bumpMap = new THREE.CanvasTexture(cBump);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(1, 8);

  cachedTrackTex = map;
  cachedTrackBump = bumpMap;
  return { map, bumpMap };
}

export function getTankGrilleTexture(): THREE.CanvasTexture {
  if (cachedGrilleTex) return cachedGrilleTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f1318';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 10) {
      ctx.fillStyle = '#2c343f';
      ctx.fillRect(4, y + 2, size - 8, 4);
      ctx.fillStyle = '#475569';
      ctx.fillRect(4, y + 2, size - 8, 1);
    }
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 6;
    ctx.strokeRect(3, 3, size - 6, size - 6);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedGrilleTex = tex;
  return tex;
}

/** Upgrades the tank's paintMat with subtle RHA weld seams, rivets, and matte roughness modulation. */
export function applyTankArmorFinish(paintMat: THREE.MeshStandardMaterial): void {
  const bump = getTankArmorBumpTexture();
  const rough = getTankArmorRoughnessTexture();
  paintMat.bumpMap = bump;
  paintMat.bumpScale = 0.032;
  paintMat.roughnessMap = rough;
  paintMat.roughness = 0.72;
  paintMat.metalness = 0.26;
  paintMat.needsUpdate = true;
}

export interface TankMaterialPalette {
  armorDark: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  gunMetal: THREE.MeshStandardMaterial;
  rubber: THREE.MeshStandardMaterial;
  trackBelt: THREE.MeshStandardMaterial;
  grille: THREE.MeshStandardMaterial;
  opticGlass: THREE.MeshStandardMaterial;
  bronze: THREE.MeshStandardMaterial;
  muzzleGlow: THREE.MeshStandardMaterial;
}

export function createTankPalette(darkHex: string, glowHex = '#f97316'): TankMaterialPalette {
  const { map: trackMap, bumpMap: trackBump } = getTankTrackTexture();
  const armorDark = mat(darkHex, 0.72, 0.28);
  armorDark.bumpMap = getTankArmorBumpTexture();
  armorDark.bumpScale = 0.025;

  const trackBelt = new THREE.MeshStandardMaterial({
    color: '#787f8a',
    map: trackMap,
    bumpMap: trackBump,
    bumpScale: 0.06,
    roughness: 0.9,
    metalness: 0.24,
  });

  const grille = new THREE.MeshStandardMaterial({
    color: '#94a3b8',
    map: getTankGrilleTexture(),
    bumpMap: getTankGrilleTexture(),
    bumpScale: 0.04,
    roughness: 0.65,
    metalness: 0.55,
  });

  const opticGlass = new THREE.MeshStandardMaterial({
    color: '#0e7490',
    emissive: '#0891b2',
    emissiveIntensity: 0.35,
    roughness: 0.08,
    metalness: 0.9,
  });

  const muzzleGlow = new THREE.MeshStandardMaterial({
    color: '#334155',
    emissive: glowHex,
    emissiveIntensity: 0.16,
    roughness: 0.36,
    metalness: 0.72,
  });

  return {
    armorDark,
    steel: mat('#475569', 0.42, 0.76),
    gunMetal: mat('#2b3440', 0.36, 0.82),
    rubber: mat('#14171c', 0.92, 0.08),
    trackBelt,
    grille,
    opticGlass,
    bronze: mat('#6b5b47', 0.55, 0.52),
    muzzleGlow,
  };
}

// ---------------------------------------------------------------------------
// Realistic Closed-Loop Tank Track Assembly (Road Wheels, Sprocket, Belt)
// ---------------------------------------------------------------------------

export interface TankTrackConfig {
  trackX: number; // absolute +/- X offset
  trackWidth: number;
  length: number; // total outer track span Z
  roadWheelCount: number;
  roadWheelRadius: number;
  roadWheelY: number;
  idlerZ: number; // front (-) Z position
  sprocketZ: number; // rear (+) Z position
  endWheelY: number;
  endWheelRadius: number;
  wheelPaintMat: THREE.MeshStandardMaterial;
  palette: TankMaterialPalette;
  showReturnRollers?: boolean;
}

/**
 * Builds true wrap-around closed-loop tank tracks with dual-disk road wheels,
 * rubber tires, bolted hubcaps, torsion-bar arms, raised front idler, and toothed rear sprocket.
 */
export function addTankTrackAssembly(
  rig: ModelRig,
  root: THREE.Group,
  bodyGroup: THREE.Group,
  cfg: TankTrackConfig,
): void {
  const beltThickness = 0.095;
  const frontX = Math.abs(cfg.idlerZ);
  const rearX = Math.abs(cfg.sprocketZ);
  const botHalf = frontX - cfg.endWheelRadius * 0.85;
  const botY = 0.0;
  const topY = cfg.endWheelY + cfg.endWheelRadius + beltThickness;

  // Build closed-loop outer/inner belt silhouette (+shapeX -> -worldZ front)
  const makeLoopGeo = (): THREE.ExtrudeGeometry => {
    const outer = new THREE.Shape();
    outer.moveTo(-botHalf, botY);
    outer.lineTo(botHalf, botY);
    outer.lineTo(frontX + cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY - 0.05);
    outer.lineTo(frontX + cfg.endWheelRadius + beltThickness * 0.4, cfg.endWheelY + cfg.endWheelRadius * 0.85);
    outer.lineTo(frontX - cfg.endWheelRadius * 0.25, topY);
    outer.lineTo(-rearX + cfg.endWheelRadius * 0.25, topY);
    outer.lineTo(-rearX - cfg.endWheelRadius - beltThickness * 0.4, cfg.endWheelY + cfg.endWheelRadius * 0.85);
    outer.lineTo(-rearX - cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY - 0.05);
    outer.closePath();

    const hole = new THREE.Path();
    const inBot = botY + beltThickness;
    const inTop = topY - beltThickness;
    hole.moveTo(-botHalf + 0.08, inBot);
    hole.lineTo(botHalf - 0.08, inBot);
    hole.lineTo(frontX + cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY - 0.02);
    hole.lineTo(frontX + cfg.endWheelRadius - beltThickness * 0.5, cfg.endWheelY + cfg.endWheelRadius * 0.65);
    hole.lineTo(frontX - cfg.endWheelRadius * 0.35, inTop);
    hole.lineTo(-rearX + cfg.endWheelRadius * 0.35, inTop);
    hole.lineTo(-rearX - cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY + cfg.endWheelRadius * 0.65);
    hole.lineTo(-rearX - cfg.endWheelRadius + beltThickness * 0.5, cfg.endWheelY - 0.02);
    hole.closePath();
    outer.holes.push(hole);

    const geo = new THREE.ExtrudeGeometry(outer, {
      depth: cfg.trackWidth,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.012,
      bevelSegments: 1,
      curveSegments: 6,
    });
    geo.translate(0, 0, -cfg.trackWidth / 2);
    geo.rotateY(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  };

  const beltGeo = makeLoopGeo();

  ([-cfg.trackX, cfg.trackX] as const).forEach((tx) => {
    const sign = tx < 0 ? -1 : 1;
    const beltMesh = shadow(new THREE.Mesh(beltGeo, cfg.palette.trackBelt));
    beltMesh.position.set(tx, 0, 0);
    bodyGroup.add(beltMesh);

    // Individual outer track grouser cleats along bottom & sloped faces for crisp close-up detail
    const cleatW = cfg.trackWidth + 0.03;
    const cleatCount = 12;
    for (let i = 0; i < cleatCount; i++) {
      const z = -botHalf + 0.14 + (i / (cleatCount - 1)) * (botHalf * 2 - 0.28);
      const cleat = new THREE.Mesh(new THREE.BoxGeometry(cleatW, 0.032, 0.09), cfg.palette.rubber);
      cleat.position.set(tx, 0.018, z);
      bodyGroup.add(cleat);
    }

    // Road wheels evenly distributed between idler & sprocket
    const span = (cfg.sprocketZ - cfg.idlerZ) - cfg.endWheelRadius * 2.1;
    const startZ = cfg.idlerZ + cfg.endWheelRadius * 1.05;
    for (let i = 0; i < cfg.roadWheelCount; i++) {
      const t = cfg.roadWheelCount === 1 ? 0.5 : i / (cfg.roadWheelCount - 1);
      const wz = startZ + t * span;

      // Torsion bar swing arm anchored to lower hull
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.34), cfg.palette.steel);
      arm.position.set(tx - sign * 0.22, cfg.roadWheelY + 0.08, wz - 0.1);
      arm.rotation.x = 0.26;
      bodyGroup.add(arm);

      const wPivot = new THREE.Group();
      wPivot.position.set(tx, cfg.roadWheelY, wz);

      // Dual rubber-rimmed road wheels
      for (const sideOff of [-cfg.trackWidth * 0.26, cfg.trackWidth * 0.26]) {
        const tire = shadow(
          new THREE.Mesh(
            new THREE.CylinderGeometry(cfg.roadWheelRadius, cfg.roadWheelRadius, cfg.trackWidth * 0.36, 14),
            cfg.palette.rubber,
          ),
        );
        tire.rotation.z = Math.PI / 2;
        tire.position.x = sideOff;
        wPivot.add(tire);

        const rim = new THREE.Mesh(
          new THREE.CylinderGeometry(cfg.roadWheelRadius * 0.74, cfg.roadWheelRadius * 0.74, cfg.trackWidth * 0.38, 12),
          cfg.wheelPaintMat,
        );
        rim.rotation.z = Math.PI / 2;
        rim.position.x = sideOff;
        wPivot.add(rim);
      }

      // Outer hub cap + ring of bolt heads
      const hub = new THREE.Mesh(
        new THREE.CylinderGeometry(cfg.roadWheelRadius * 0.3, cfg.roadWheelRadius * 0.33, cfg.trackWidth * 0.96, 10),
        cfg.palette.steel,
      );
      hub.rotation.z = Math.PI / 2;
      wPivot.add(hub);

      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055, 0.055, cfg.trackWidth * 1.02, 6),
        cfg.palette.gunMetal,
      );
      bolt.rotation.z = Math.PI / 2;
      wPivot.add(bolt);

      root.add(wPivot);
      rig.wheels.push(wPivot);
    }

    // Optional upper return rollers
    if (cfg.showReturnRollers !== false) {
      for (const rz of [-1.25, 0, 1.25]) {
        const roller = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, cfg.trackWidth * 0.7, 8),
          cfg.palette.steel,
        );
        roller.rotation.z = Math.PI / 2;
        roller.position.set(tx, topY - 0.17, rz);
        bodyGroup.add(roller);
      }
    }

    // Raised Front Idler Wheel
    const idlerPivot = new THREE.Group();
    idlerPivot.position.set(tx, cfg.endWheelY, cfg.idlerZ);
    const idlerRim = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(cfg.endWheelRadius, cfg.endWheelRadius, cfg.trackWidth * 0.88, 14),
        cfg.palette.steel,
      ),
    );
    idlerRim.rotation.z = Math.PI / 2;
    idlerPivot.add(idlerRim);
    const idlerCap = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.endWheelRadius * 0.56, cfg.endWheelRadius * 0.56, cfg.trackWidth * 0.96, 10),
      cfg.wheelPaintMat,
    );
    idlerCap.rotation.z = Math.PI / 2;
    idlerPivot.add(idlerCap);
    root.add(idlerPivot);
    rig.wheels.push(idlerPivot);

    // Raised Rear Toothed Drive Sprocket
    const spPivot = new THREE.Group();
    spPivot.position.set(tx, cfg.endWheelY, cfg.sprocketZ);
    const spCore = shadow(
      new THREE.Mesh(
        new THREE.CylinderGeometry(cfg.endWheelRadius * 0.92, cfg.endWheelRadius * 0.92, cfg.trackWidth * 0.88, 12),
        cfg.palette.gunMetal,
      ),
    );
    spCore.rotation.z = Math.PI / 2;
    spPivot.add(spCore);
    // Visible sprocket teeth around perimeter
    const toothCount = 10;
    for (let t = 0; t < toothCount; t++) {
      const a = (t / toothCount) * Math.PI * 2;
      const tooth = new THREE.Mesh(
        new THREE.BoxGeometry(cfg.trackWidth * 0.94, 0.075, 0.085),
        cfg.palette.steel,
      );
      tooth.position.set(0, Math.sin(a) * (cfg.endWheelRadius * 0.94), Math.cos(a) * (cfg.endWheelRadius * 0.94));
      tooth.rotation.x = -a;
      spPivot.add(tooth);
    }
    const spHub = new THREE.Mesh(
      new THREE.CylinderGeometry(cfg.endWheelRadius * 0.42, cfg.endWheelRadius * 0.46, cfg.trackWidth * 1.04, 10),
      cfg.palette.steel,
    );
    spHub.rotation.z = Math.PI / 2;
    spPivot.add(spHub);
    root.add(spPivot);
    rig.wheels.push(spPivot);
  });
}

// ---------------------------------------------------------------------------
// Authentic Secondary Mechanical Assemblies
// ---------------------------------------------------------------------------

/** Multi-tube smoke grenade dispenser bank mounted on turret cheeks. */
export function addSmokeLauncherBank(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  sideSign: 1 | -1,
  count: number,
  palette: TankMaterialPalette,
): void {
  const bank = new THREE.Group();
  bank.position.copy(pos);
  bank.rotation.y = sideSign * -0.32;

  const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.14 + count * 0.06, 0.12, 0.12), palette.steel);
  bank.add(bracket);

  for (let i = 0; i < count; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const tube = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.28, 8), palette.gunMetal));
    tube.rotation.x = Math.PI / 2 - 0.36 - row * 0.14;
    tube.position.set((col - 1) * 0.095, 0.05 + row * 0.095, -0.09);
    bank.add(tube);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.03, 8), palette.rubber);
    cap.rotation.x = Math.PI / 2 - 0.36 - row * 0.14;
    cap.position.set((col - 1) * 0.095, 0.1 + row * 0.11, -0.22);
    bank.add(cap);
  }
  parent.add(bank);
}

/** Realistic tubular steel turret bustle storage rack (hollow frame, not a solid block). */
export function addTurretBasketRack(
  parent: THREE.Object3D,
  width: number,
  height: number,
  depth: number,
  zCenter: number,
  yBottom: number,
  palette: TankMaterialPalette,
): void {
  const rack = new THREE.Group();
  rack.position.set(0, yBottom, zCenter);
  const railMat = palette.steel;

  // Floor grating
  const floor = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, depth), palette.grille);
  rack.add(floor);

  // Horizontal upper & mid perimeter rails
  for (const ry of [height * 0.5, height]) {
    const rearRail = new THREE.Mesh(new THREE.BoxGeometry(width, 0.035, 0.035), railMat);
    rearRail.position.set(0, ry, depth / 2);
    rack.add(rearRail);
    for (const sx of [-width / 2, width / 2]) {
      const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.035, depth), railMat);
      sideRail.position.set(sx, ry, 0);
      rack.add(sideRail);
    }
  }

  // Vertical posts along rear & sides
  const rearPosts = Math.max(4, Math.round(width / 0.34));
  for (let i = 0; i <= rearPosts; i++) {
    const px = -width / 2 + (i / rearPosts) * width;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, height, 0.03), railMat);
    post.position.set(px, height / 2, depth / 2);
    rack.add(post);
  }
  for (const sx of [-width / 2, width / 2]) {
    for (const sz of [-depth * 0.35, 0, depth * 0.35]) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.03, height, 0.03), railMat);
      post.position.set(sx, height / 2, sz);
      rack.add(post);
    }
  }

  // Stowed rolled tarp / equipment duffel inside rack
  const tarp = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, width * 0.62, 10), palette.bronze));
  tarp.rotation.z = Math.PI / 2;
  tarp.position.set(0, 0.17, 0.04);
  rack.add(tarp);

  parent.add(rack);
}

/** Realistic smoothbore MBT main cannon with thermal shroud bands, eccentric bore evacuator, MRS & bore recess. */
export function addTankCannon(
  parent: THREE.Object3D,
  opts: {
    y: number;
    mantletZ: number;
    mantletW: number;
    mantletH: number;
    barrelLength: number;
    barrelRadius: number;
    evacPosRatio: number; // 0..1 from mantlet toward muzzle
    evacRadiusScale?: number;
    evacLength?: number;
    hasThermalBands?: boolean;
    coaxOffsetX?: number;
    barrelMat?: THREE.MeshStandardMaterial;
    evacMat?: THREE.MeshStandardMaterial;
    palette: TankMaterialPalette;
  },
): void {
  const bMat = opts.barrelMat ?? opts.palette.gunMetal;
  const eMat = opts.evacMat ?? opts.palette.armorDark;

  // Armored mantlet cradle + fabric dust collar
  const mantlet = shadow(
    new THREE.Mesh(new THREE.BoxGeometry(opts.mantletW, opts.mantletH, 0.44), opts.palette.armorDark),
  );
  mantlet.position.set(0, opts.y, opts.mantletZ);
  parent.add(mantlet);

  const collar = shadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(opts.barrelRadius * 1.95, opts.barrelRadius * 2.25, 0.34, 12),
      opts.palette.rubber,
    ),
  );
  collar.rotation.x = Math.PI / 2;
  collar.position.set(0, opts.y, opts.mantletZ - 0.28);
  parent.add(collar);

  // Coaxial machine gun port
  const coaxX = opts.coaxOffsetX ?? 0.24;
  const coax = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 6), opts.palette.gunMetal);
  coax.rotation.x = Math.PI / 2;
  coax.position.set(coaxX, opts.y + 0.03, opts.mantletZ - 0.3);
  parent.add(coax);

  // Main tapered gun tube
  const startZ = opts.mantletZ - 0.36;
  const barrel = shadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(opts.barrelRadius * 0.84, opts.barrelRadius * 1.15, opts.barrelLength, 14),
      bMat,
    ),
  );
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, opts.y, startZ - opts.barrelLength / 2);
  parent.add(barrel);

  // Thermal sleeve clamp bands along tube
  if (opts.hasThermalBands !== false) {
    for (const ratio of [0.22, 0.62, 0.82]) {
      const bandZ = startZ - opts.barrelLength * ratio;
      const rBand = opts.barrelRadius * (1.15 - 0.31 * ratio) + 0.015;
      const band = new THREE.Mesh(
        new THREE.CylinderGeometry(rBand, rBand, 0.06, 12),
        opts.palette.steel,
      );
      band.rotation.x = Math.PI / 2;
      band.position.set(0, opts.y, bandZ);
      parent.add(band);
    }
  }

  // Bore evacuator (fume extractor)
  const evacZ = startZ - opts.barrelLength * opts.evacPosRatio;
  const evacR = opts.barrelRadius * (opts.evacRadiusScale ?? 1.62);
  const evacL = opts.evacLength ?? 0.68;
  const evac = shadow(new THREE.Mesh(new THREE.CylinderGeometry(evacR, evacR, evacL, 14), eMat));
  evac.rotation.x = Math.PI / 2;
  evac.position.set(0, opts.y + 0.012, evacZ);
  parent.add(evac);

  // Tapered end cones on bore evacuator
  for (const dir of [-1, 1] as const) {
    const cone = new THREE.Mesh(
      new THREE.CylinderGeometry(
        dir < 0 ? opts.barrelRadius * 0.96 : evacR,
        dir < 0 ? evacR : opts.barrelRadius * 1.04,
        0.13,
        14,
      ),
      eMat,
    );
    cone.rotation.x = Math.PI / 2;
    cone.position.set(0, opts.y + 0.01, evacZ + dir * (evacL / 2 + 0.065));
    parent.add(cone);
  }

  // Reinforced muzzle collar + MRS (Muzzle Reference Sensor) mast + dark recessed bore
  const tipZ = startZ - opts.barrelLength;
  const muzzle = shadow(
    new THREE.Mesh(
      new THREE.CylinderGeometry(opts.barrelRadius * 1.18, opts.barrelRadius * 1.1, 0.24, 12),
      opts.palette.gunMetal,
    ),
  );
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.set(0, opts.y, tipZ + 0.08);
  parent.add(muzzle);

  const mrs = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.14, 0.04), opts.palette.steel);
  mrs.position.set(0, opts.y + opts.barrelRadius * 1.38, tipZ + 0.14);
  parent.add(mrs);

  const bore = new THREE.Mesh(
    new THREE.CircleGeometry(opts.barrelRadius * 0.72, 12),
    mat('#05070a', 0.95, 0.05),
  );
  bore.rotation.y = Math.PI;
  bore.position.set(0, opts.y, tipZ - 0.041);
  parent.add(bore);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(opts.barrelRadius * 0.92, 0.011, 6, 14),
    opts.palette.muzzleGlow,
  );
  glowRing.position.set(0, opts.y, tipZ - 0.036);
  parent.add(glowRing);
}

/** Remote Weapon Station (CROWS II) or heavy pintle machine gun with ammo box & optics. */
export function addRoofMachineGun(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  palette: TankMaterialPalette,
  isRemoteStation = true,
): void {
  const g = new THREE.Group();
  g.position.copy(pos);

  if (isRemoteStation) {
    const pedestal = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.22, 0.16, 10), palette.steel));
    g.add(pedestal);
    const yoke = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.22), palette.armorDark));
    yoke.position.set(0, 0.16, 0);
    g.add(yoke);
    const sensor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, 0.16), palette.gunMetal);
    sensor.position.set(0.14, 0.24, -0.05);
    g.add(sensor);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.038, 10), palette.opticGlass);
    lens.rotation.y = Math.PI;
    lens.position.set(0.14, 0.24, -0.132);
    g.add(lens);
  }

  const receiverY = isRemoteStation ? 0.25 : 0.1;
  const receiver = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.11, 0.44), palette.gunMetal));
  receiver.position.set(0, receiverY, -0.04);
  g.add(receiver);

  const ammoBox = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.14, 0.22), palette.bronze);
  ammoBox.position.set(-0.11, receiverY - 0.02, 0.04);
  g.add(ammoBox);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.68, 8), palette.gunMetal);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, receiverY + 0.015, -0.56);
  g.add(barrel);

  const jacket = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 0.26, 8), palette.steel);
  jacket.rotation.x = Math.PI / 2;
  jacket.position.set(0, receiverY + 0.015, -0.35);
  g.add(jacket);

  parent.add(g);
}

/** Armored panoramic commander thermal sight (CITV / PERI) with glossy optical window. */
export function addCommanderSight(
  parent: THREE.Object3D,
  pos: THREE.Vector3,
  palette: TankMaterialPalette,
  tall = true,
): void {
  const s = new THREE.Group();
  s.position.copy(pos);
  const h = tall ? 0.3 : 0.2;
  const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, h, 10), palette.armorDark));
  base.position.y = h / 2;
  s.add(base);
  const head = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.26), palette.armorDark));
  head.position.set(0, h + 0.07, 0);
  s.add(head);
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(0.16, 0.1), palette.opticGlass);
  glass.rotation.y = Math.PI;
  glass.position.set(0, h + 0.07, -0.133);
  s.add(glass);
  parent.add(s);
}

/** Heavy steel front/rear towing shackles and armored whip antennas. */
export function addTankDetails(
  parent: THREE.Object3D,
  opts: {
    antennas: ReadonlyArray<readonly [number, number, number, number]>; // [x, y, z, len]
    towZFront?: number;
    towZRear?: number;
    towY?: number;
    towX?: number;
    palette: TankMaterialPalette;
  },
): void {
  for (const [ax, ay, az, len] of opts.antennas) {
    const springBase = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.14, 8), opts.palette.rubber);
    springBase.position.set(ax, ay + 0.07, az);
    parent.add(springBase);
    const whip = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.02, len, 6), opts.palette.gunMetal);
    whip.position.set(ax, ay + 0.14 + len / 2, az + 0.06);
    whip.rotation.x = 0.09;
    parent.add(whip);
  }
  const ty = opts.towY ?? 0.72;
  const tx = opts.towX ?? 0.68;
  if (opts.towZFront !== undefined) {
    for (const sx of [-tx, tx]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 6, 10, Math.PI * 1.3), opts.palette.steel);
      hook.position.set(sx, ty, opts.towZFront);
      hook.rotation.y = Math.PI / 2;
      parent.add(hook);
    }
  }
  if (opts.towZRear !== undefined) {
    for (const sx of [-tx, tx]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.024, 6, 10, Math.PI * 1.3), opts.palette.steel);
      hook.position.set(sx, ty, opts.towZRear);
      hook.rotation.y = Math.PI / 2;
      parent.add(hook);
    }
  }
}

/** Armored military brush-guard headlights & blackout taillights wired into rig lighting. */
export function addTankLights(
  rig: ModelRig,
  bodyGroup: THREE.Group,
  opts: {
    frontX: number;
    frontY: number;
    frontZ: number;
    rearX: number;
    rearY: number;
    rearZ: number;
    palette: TankMaterialPalette;
  },
): void {
  const headMat = new THREE.MeshStandardMaterial({
    color: '#fef9c3',
    emissive: '#fef08a',
    emissiveIntensity: 0.9,
    roughness: 0.15,
    metalness: 0.1,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: '#ef4444',
    emissive: '#b91c1c',
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.1,
  });

  for (const sx of [-1, 1] as const) {
    const guard = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.18, 0.18), opts.palette.steel);
    guard.position.set(sx * opts.frontX, opts.frontY, opts.frontZ);
    bodyGroup.add(guard);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.04), headMat);
    hl.position.set(sx * opts.frontX, opts.frontY, opts.frontZ - 0.095);
    bodyGroup.add(hl);
    rig.headlightMeshes.push(hl);

    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.04), tailMat);
    tl.position.set(sx * opts.rearX, opts.rearY, opts.rearZ + 0.03);
    bodyGroup.add(tl);
    rig.taillightMeshes.push(tl);
  }
}

/** Shared helper for sloped composite wedge hull or turret using beveled ExtrudeGeometry. */
export function buildArmoredWedge(
  profile: ReadonlyArray<readonly [number, number]>,
  width: number,
  bevelThickness: number,
  bevelSize: number,
  material: THREE.Material,
): THREE.Mesh {
  return shadow(new THREE.Mesh(buildProfileExtrude(profile, width, bevelThickness, bevelSize, 2), material));
}
