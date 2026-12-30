import * as THREE from 'three';
import type { ModelRig, ObjectPlugin } from '../../../objects/types.ts';
import { mat, shadow } from '../../../objects/shared.ts';
import { parsePaintTunnelSpec, type PaintTunnelSpec } from '../../../sim/colorTunnel.ts';

function createGrayscaleCurtainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 256, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.92)');
    grad.addColorStop(0.5, 'rgba(255,255,255,0.58)');
    grad.addColorStop(0.85, 'rgba(255,255,255,0.28)');
    grad.addColorStop(1, 'rgba(255,255,255,0.04)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 18; i++) {
      const x = (i / 18) * 256 + ((i * 19) % 9);
      const w = 6 + (i % 4) * 3;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.96)' : 'rgba(235,235,235,0.82)';
      const len = 140 + ((i * 37) % 100);
      ctx.fillRect(x, 0, w, len);
      ctx.beginPath();
      ctx.arc(x + w * 0.5, len, w * 0.65, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createGrayscaleSprayFanTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, 128, 256);
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.32, 'rgba(255,255,255,0.72)');
    grad.addColorStop(0.82, 'rgba(255,255,255,0.22)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(52, 0);
    ctx.lineTo(76, 0);
    ctx.lineTo(124, 256);
    ctx.lineTo(4, 256);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 20; i++) {
      const dx = 18 + ((i * 29) % 92);
      const dy = 20 + ((i * 47) % 210);
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath();
      ctx.arc(dx, dy, 2.5 + (i % 3) * 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createPaintSignTexture(label: string, hex: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const col = new THREE.Color(hex);
    const luma = col.r * 0.299 + col.g * 0.587 + col.b * 0.114;
    const textCol = luma > 0.62 ? '#0f172a' : '#ffffff';

    ctx.fillStyle = hex;
    ctx.beginPath();
    ctx.roundRect(8, 8, 496, 112, 24);
    ctx.fill();

    ctx.lineWidth = 8;
    ctx.strokeStyle = luma > 0.62 ? '#0f172a' : 'rgba(255,255,255,0.92)';
    ctx.stroke();

    ctx.fillStyle = textCol;
    ctx.font = '900 58px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label.toUpperCase().slice(0, 14), 256, 66);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Updates an active single Paint Wash Booth's color, emissive glow, curtain tint,
 * spray fan tint, spinning rollers, wet floor pool, and overhead signboard INSTANTLY
 * without rebuilding or flickering the 3D geometry.
 */
export function updatePaintBoothColor(rig: ModelRig, spec: PaintTunnelSpec, labelOverride?: string): void {
  const col = new THREE.Color(spec.hex);
  const label = (labelOverride ?? spec.nameEn).trim() || spec.nameEn;

  const paintMats = rig.bodyGroup.userData.paintBoothMats as THREE.MeshStandardMaterial[] | undefined;
  if (paintMats) {
    for (const m of paintMats) {
      m.color.copy(col);
      m.emissive.copy(col);
    }
  }

  const curtain = rig.bodyGroup.getObjectByName('paint_curtain') as THREE.Mesh | undefined;
  if (curtain) {
    (curtain.material as THREE.MeshBasicMaterial).color.copy(col);
  }

  const fanMat = rig.bodyGroup.userData.paintFanMat as THREE.MeshBasicMaterial | undefined;
  if (fanMat) {
    fanMat.color.copy(col);
  }

  const signMat = rig.bodyGroup.userData.paintSignMat as THREE.MeshBasicMaterial | undefined;
  if (signMat) {
    const oldTex = signMat.map;
    signMat.map = createPaintSignTexture(label, spec.hex);
    signMat.needsUpdate = true;
    oldTex?.dispose();
  }
}

function buildRollerMesh(
  length: number,
  radius: number,
  paintMat: THREE.MeshStandardMaterial,
  darkSteel: THREE.MeshStandardMaterial,
  vertical: boolean,
): THREE.Group {
  const g = new THREE.Group();
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.34, radius * 0.34, length + 0.35, 10),
    darkSteel,
  );
  g.add(core);
  const bristleCount = 6;
  const segH = length / bristleCount;
  for (let i = 0; i < bristleCount; i++) {
    const y = -length / 2 + segH * (i + 0.5);
    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 0.88, segH * 0.86, 12),
      paintMat,
    );
    ring.position.y = y;
    g.add(ring);
    // Soft bristle fins so rotation reads clearly
    for (let f = 0; f < 4; f++) {
      const a = (f / 4) * Math.PI * 2 + (i % 2) * 0.4;
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, segH * 0.65, radius * 0.55), paintMat);
      fin.position.set(Math.sin(a) * radius * 0.9, y, Math.cos(a) * radius * 0.9);
      fin.rotation.y = a;
      g.add(fin);
    }
  }
  if (!vertical) {
    g.rotation.z = Math.PI / 2;
  }
  return g;
}

const objectPlugin: ObjectPlugin = {
  order: 37,
  id: 'color_tunnel',
  name: 'Terowongan Warna',
  category: 'dekorasi',
  interaction: 'decor',
  defaultColor: '#ec4899',
  defaultScale: 1,
  halfExtents: { x: 4.4, y: 4.2, z: 3.8 },
  mass: 1800,
  maxSpeed: 0,
  tags: ['terowongan', 'warna', 'carwash', 'pelangi', 'edukasi', 'anak'],
  description: 'Booth pencucian & pengecatan warna otomatis dengan rol sikat berputar, tirai cat, semprotan aktif, tangki cat di atas, dan papan nama warna dinamis.',
  build3D({ obj, bodyGroup, trimMat, darkSteel }) {
    const paintSpec = parsePaintTunnelSpec(obj.decalText);
    const archCount = 3;
    const spacing = paintSpec ? 3.5 : 2.15;

    if (paintSpec) {
      const col = new THREE.Color(paintSpec.hex);
      const archMat = mat(paintSpec.hex, 0.18, 0.14, { emissive: col, emissiveIntensity: 0.34 });
      const tankMat = mat(paintSpec.hex, 0.22, 0.24, { emissive: col, emissiveIntensity: 0.14 });
      const beaconMat = mat(paintSpec.hex, 0.14, 0.06, { emissive: col, emissiveIntensity: 0.65 });
      const rollerMat = mat(paintSpec.hex, 0.52, 0.05, { emissive: col, emissiveIntensity: 0.16 });
      const floorMat = mat(paintSpec.hex, 0.12, 0.22, {
        transparent: true,
        opacity: 0.82,
        emissive: col,
        emissiveIntensity: 0.2,
      });
      bodyGroup.userData.paintBoothMats = [archMat, tankMat, beaconMat, rollerMat, floorMat];

      // 3 wide bold painted arches with overhead chrome collar
      for (let k = 0; k < archCount; k++) {
        const zOff = (k - (archCount - 1) / 2) * spacing;
        const archG = new THREE.Group();
        archG.position.z = zOff;

        const frame = shadow(new THREE.Mesh(new THREE.TorusGeometry(5.05, 0.22, 12, 36, Math.PI), darkSteel));
        frame.position.y = 1.25;
        archG.add(frame);

        const mainBand = shadow(new THREE.Mesh(new THREE.TorusGeometry(4.62, 0.38, 14, 36, Math.PI), archMat));
        mainBand.position.y = 1.25;
        archG.add(mainBand);

        const innerGlow = new THREE.Mesh(
          new THREE.TorusGeometry(4.18, 0.14, 10, 32, Math.PI),
          mat('#ffffff', 0.16, 0.08, { emissive: new THREE.Color('#ffffff'), emissiveIntensity: 0.55 }),
        );
        innerGlow.position.y = 1.25;
        archG.add(innerGlow);

        for (const sx of [-4.62, 4.62]) {
          const plinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.76, 0.32, 16), darkSteel));
          plinth.position.set(sx, 0.16, 0);
          archG.add(plinth);
          const colPost = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.56, 1.65, 16), tankMat));
          colPost.position.set(sx, 1.0, 0);
          archG.add(colPost);
          const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), beaconMat);
          beacon.position.set(sx, 1.96, 0);
          archG.add(beacon);
        }
        bodyGroup.add(archG);
      }

      // Horizontal steel roof beams connecting arches
      for (const sx of [-3.4, 3.4]) {
        const beam = shadow(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, spacing * (archCount - 1) + 0.6), darkSteel));
        beam.position.set(sx, 4.85, 0);
        bodyGroup.add(beam);
      }

      // Giant overhead paint tank
      const tank = shadow(new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.15, 5.4, 24), tankMat));
      tank.rotation.z = Math.PI / 2;
      tank.position.set(0, 7.1, 0);
      bodyGroup.add(tank);
      for (const sx of [-2.7, 2.7]) {
        const cap = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), trimMat);
        cap.scale.set(0.35, 1, 1);
        cap.position.set(sx, 7.1, 0);
        bodyGroup.add(cap);
      }

      for (const sx of [-3.6, 3.6]) {
        const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.55, 10), trimMat);
        pipe.position.set(sx, 5.8, 0);
        bodyGroup.add(pipe);
      }

      // Dynamic front & back color signboard banners
      const signTex = createPaintSignTexture(paintSpec.nameEn, paintSpec.hex);
      const signMat = new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide });
      bodyGroup.userData.paintSignMat = signMat;
      const signFront = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), signMat);
      signFront.name = 'paint_sign_front';
      signFront.position.set(0, 6.45, spacing + 0.9);
      bodyGroup.add(signFront);
      const signBack = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.45), signMat);
      signBack.name = 'paint_sign_back';
      signBack.position.set(0, 6.45, -spacing - 0.9);
      signBack.rotation.y = Math.PI;
      bodyGroup.add(signBack);

      // Spinning soft paint rollers inside the booth (left, right, overhead)
      const brushL = buildRollerMesh(3.4, 0.72, rollerMat, darkSteel, true);
      brushL.name = 'paint_brush_l';
      brushL.position.set(-2.95, 2.0, -0.5);
      bodyGroup.add(brushL);

      const brushR = buildRollerMesh(3.4, 0.72, rollerMat, darkSteel, true);
      brushR.name = 'paint_brush_r';
      brushR.position.set(2.95, 2.0, -0.5);
      bodyGroup.add(brushR);

      const brushTop = buildRollerMesh(5.6, 0.62, rollerMat, darkSteel, false);
      brushTop.name = 'paint_brush_top';
      brushTop.position.set(0, 3.85, 0.8);
      bodyGroup.add(brushTop);

      // Animated cascading paint curtain (grayscale texture tinted dynamically!)
      const curtainTex = createGrayscaleCurtainTexture();
      const curtainMat = new THREE.MeshBasicMaterial({
        map: curtainTex,
        color: col.clone(),
        transparent: true,
        opacity: 0.54,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const curtain = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 4.6), curtainMat);
      curtain.name = 'paint_curtain';
      curtain.position.set(0, 2.55, 1.6);
      bodyGroup.add(curtain);

      // Side & ceiling paint spray nozzle jets (grayscale fan texture tinted dynamically!)
      const sprayGroup = new THREE.Group();
      sprayGroup.name = 'paint_spray_group';
      const fanTex = createGrayscaleSprayFanTexture();
      const fanMat = new THREE.MeshBasicMaterial({
        map: fanTex,
        color: col.clone(),
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      bodyGroup.userData.paintFanMat = fanMat;
      for (const sx of [-3.65, 3.65]) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, spacing * 1.45), darkSteel);
        bar.position.set(sx, 2.5, 0);
        bodyGroup.add(bar);
        for (const sz of [-1.5, 0, 1.5]) {
          const nozzle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.34, 8), trimMat);
          nozzle.rotation.z = sx < 0 ? -Math.PI / 2 : Math.PI / 2;
          nozzle.position.set(sx + (sx < 0 ? 0.18 : -0.18), 2.5, sz);
          bodyGroup.add(nozzle);

          const fanHolder = new THREE.Group();
          fanHolder.position.set(sx + (sx < 0 ? 0.25 : -0.25), 2.5, sz);
          fanHolder.rotation.z = sx < 0 ? Math.PI / 2 : -Math.PI / 2;
          const fan = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.9), fanMat);
          fan.position.y = -1.45;
          fanHolder.add(fan);
          sprayGroup.add(fanHolder);
        }
      }
      for (const ox of [-1.9, 0, 1.9]) {
        const topNozzle = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.32, 8), trimMat);
        topNozzle.position.set(ox, 4.95, 0);
        bodyGroup.add(topNozzle);
        const topFan = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 3.2), fanMat);
        topFan.position.set(ox, 3.3, 0);
        sprayGroup.add(topFan);
      }
      bodyGroup.add(sprayGroup);

      // Glossy wet paint floor deck raised cleanly above terrain + bright guide rails
      const floorPool = new THREE.Mesh(
        new THREE.BoxGeometry(8.4, 0.16, spacing * archCount + 2.0),
        floorMat,
      );
      floorPool.name = 'paint_floor_pool';
      floorPool.position.y = 0.08;
      bodyGroup.add(floorPool);

      for (const sx of [-3.85, 3.85]) {
        const rail = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.28, spacing * archCount + 1.8),
          mat('#facc15', 0.32, 0.15),
        );
        rail.position.set(sx, 0.16, 0);
        bodyGroup.add(rail);
      }
      return;
    }

    // Default rainbow decorative tunnel (unchanged for existing maps)
    const rainbowBands = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    for (let k = 0; k < archCount; k++) {
      const zOff = (k - (archCount - 1) / 2) * spacing;
      const archG = new THREE.Group();
      archG.position.z = zOff;

      const frame = shadow(new THREE.Mesh(new THREE.TorusGeometry(4.92, 0.16, 10, 32, Math.PI), darkSteel));
      frame.position.y = 1.25;
      archG.add(frame);

      rainbowBands.forEach((hex, idx) => {
        const rad = 4.65 - idx * 0.28;
        const tube = new THREE.Mesh(
          new THREE.TorusGeometry(rad, 0.19, 12, 32, Math.PI),
          mat(hex, 0.22, 0.12, {
            emissive: new THREE.Color(hex),
            emissiveIntensity: 0.28,
          }),
        );
        tube.position.y = 1.25;
        archG.add(tube);
      });

      for (const sx of [-4.55, 4.55]) {
        const plinth = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.68, 0.28, 14), darkSteel));
        plinth.position.set(sx, 0.14, 0);
        archG.add(plinth);
        const col = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.52, 1.72, 16), trimMat));
        col.position.set(sx, 1.0, 0);
        archG.add(col);
        const cap = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 14, 12),
          mat('#ffffff', 0.15, 0.06, { emissive: new THREE.Color('#e0f2fe'), emissiveIntensity: 0.4 }),
        );
        cap.position.set(sx, 1.94, 0);
        archG.add(cap);
      }
      bodyGroup.add(archG);
    }

    for (let i = 0; i < 6; i++) {
      const rx = -2.75 + i * 1.1;
      const ribbon = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 1.45, 0.08),
        mat(rainbowBands[i], 0.55, 0.04, { transparent: true, opacity: 0.78 }),
      );
      ribbon.position.set(rx, 4.1, 0);
      bodyGroup.add(ribbon);
    }

    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(8.2, 0.08, spacing * archCount + 1.5),
      mat('#f8fafc', 0.18, 0.18, { transparent: true, opacity: 0.52 }),
    );
    pad.position.y = 0.04;
    bodyGroup.add(pad);

    for (const sx of [-3.65, 3.65]) {
      const rail = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.22, spacing * archCount + 1.2),
        mat('#facc15', 0.35, 0.15),
      );
      rail.position.set(sx, 0.11, 0);
      bodyGroup.add(rail);
    }
  },
};

export default objectPlugin;
