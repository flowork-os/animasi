import * as THREE from 'three';
import { mat, shadow } from '../../objects/shared.ts';
import { getLicensePlateTexture } from './textures.ts';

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

  const rim = new THREE.Mesh(new THREE.TorusGeometry(radius, radius * 0.14, 8, 16), outerMat);
  rim.position.z = length * 0.48;
  group.add(rim);

  const bore = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.86, 12), mat('#07090d', 0.9, 0.1));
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
