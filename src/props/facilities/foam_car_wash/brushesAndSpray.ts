import * as THREE from 'three';
import { mat, shadow } from '../../../objects/shared.ts';
import { createSprayFanTexture } from './textures.ts';

export function buildWashBrushesAndSpray(
  bodyGroup: THREE.Group,
  trimMat: THREE.Material,
  steelMat: THREE.Material,
  nozzleMat: THREE.Material,
): void {
  const makeBrush = (name: string, colorHex: string, x: number) => {
    const g = new THREE.Group();
    g.name = name;
    g.position.set(x, 2.28, 0);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 4.15, 10), trimMat));
    for (let i = 0; i < 7; i++) {
      const y = -1.75 + i * 0.58;
      const disc = shadow(
        new THREE.Mesh(
          new THREE.CylinderGeometry(0.88, 0.88, 0.46, 12),
          mat(i % 2 === 0 ? colorHex : '#f1f5f9', 0.62, 0.04),
        ),
      );
      disc.position.y = y;
      g.add(disc);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.2, 0.26), mat(colorHex, 0.55, 0.05));
      fin.position.y = y;
      fin.rotation.y = (i * Math.PI) / 4;
      g.add(fin);
    }
    return g;
  };

  bodyGroup.add(makeBrush('wash_brush_l', '#0284c7', -3.05));
  bodyGroup.add(makeBrush('wash_brush_r', '#0284c7', 3.05));

  const topBrush = new THREE.Group();
  topBrush.name = 'wash_brush_top';
  topBrush.position.set(0, 4.22, 0);
  const tCore = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 6.2, 14), mat('#0ea5e9', 0.52, 0.08));
  tCore.rotation.z = Math.PI / 2;
  topBrush.add(tCore);
  for (let i = 0; i < 5; i++) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.22, 1.72), mat('#f1f5f9', 0.62, 0.04));
    fin.rotation.x = (i * Math.PI) / 5;
    topBrush.add(fin);
  }
  bodyGroup.add(topBrush);

  const sprayFanTex = createSprayFanTexture();
  const sprayFanMat = new THREE.MeshBasicMaterial({
    map: sprayFanTex,
    color: '#e0f2fe',
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });

  const sprayGroup = new THREE.Group();
  sprayGroup.name = 'wash_spray_group';
  bodyGroup.add(sprayGroup);

  const addSprayJet = (pos: THREE.Vector3, rotX: number, rotZ: number, len = 3.2, width = 1.45) => {
    const jet = new THREE.Group();
    jet.position.copy(pos);
    jet.rotation.set(rotX, 0, rotZ);

    const p1 = new THREE.Mesh(new THREE.PlaneGeometry(width, len), sprayFanMat);
    p1.position.y = -len * 0.5;
    const p2 = new THREE.Mesh(new THREE.PlaneGeometry(width * 0.8, len), sprayFanMat);
    p2.position.y = -len * 0.5;
    p2.rotation.y = Math.PI / 2;
    jet.add(p1, p2);
    sprayGroup.add(jet);
  };

  for (const sx of [-3.92, 3.92]) {
    const sign = sx < 0 ? 1 : -1;
    for (const sz of [-2.15, 1.15]) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 4.6, 10), steelMat);
      pipe.position.set(sx, 2.55, sz);
      bodyGroup.add(pipe);

      for (let i = 0; i < 3; i++) {
        const ny = 1.25 + i * 1.15;
        const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.08, 0.24, 8), nozzleMat);
        nozzle.rotation.z = sign * (Math.PI / 2);
        nozzle.position.set(sx + sign * 0.14, ny, sz);
        bodyGroup.add(nozzle);

        addSprayJet(
          new THREE.Vector3(sx + sign * 0.22, ny, sz),
          0,
          sign * (Math.PI / 2 - 0.18),
          3.3,
          1.45,
        );
      }
    }
  }

  const topPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 7.9, 12), steelMat);
  topPipe.rotation.z = Math.PI / 2;
  topPipe.position.set(0, 4.78, -2.15);
  bodyGroup.add(topPipe);
  for (const nx of [-2.4, -0.8, 0.8, 2.4]) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 0.24, 8), nozzleMat);
    tip.position.set(nx, 4.64, -2.15);
    bodyGroup.add(tip);
    addSprayJet(new THREE.Vector3(nx, 4.56, -2.15), 0.14, 0, 3.85, 1.8);
  }
}
