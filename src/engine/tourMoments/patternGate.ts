import * as THREE from 'three';
import type { TourPatternToken } from '../../sim/tourMoments/index.ts';

export interface PatternGatePropHandle {
  group: THREE.Group;
  update: (clockSec: number, revealed: boolean) => void;
  dispose: () => void;
}

function makeTokenMesh(token: TourPatternToken, size = 0.85): THREE.Mesh {
  const mat = new THREE.MeshStandardMaterial({
    color: token.colorHex,
    emissive: token.colorHex,
    emissiveIntensity: 0.28,
    roughness: 0.25,
    metalness: 0.15,
  });
  let geo: THREE.BufferGeometry;
  if (token.shape === 'sphere') geo = new THREE.SphereGeometry(size * 0.62, 16, 12);
  else if (token.shape === 'cone') geo = new THREE.ConeGeometry(size * 0.62, size * 1.15, 14);
  else if (token.shape === 'star') geo = new THREE.OctahedronGeometry(size * 0.68, 0);
  else geo = new THREE.BoxGeometry(size, size, size);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  return mesh;
}

function makeSignTexture(text: string, accentHex: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.fillStyle = accentHex;
    ctx.fillRect(0, 0, 512, 16);
    ctx.fillRect(0, 112, 512, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 48px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildPatternGateProp(
  sequence: readonly TourPatternToken[],
  answer: TourPatternToken,
  isId: boolean,
): PatternGatePropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_pattern_train';

  const textures: THREE.CanvasTexture[] = [];
  const spinTokens: THREE.Mesh[] = [];

  // Roadside preview pedestals showing sequence (e.g. A - B - A - ?) before the gate
  const pedMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.35 });
  const totalSlots = sequence.length + 1;
  for (let i = 0; i < totalSlots; i++) {
    const zPos = 8.2 - i * 3.1;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.85, 1.35, 12), pedMat);
    ped.position.set(-5.6, 0.675, zPos);
    ped.castShadow = true;
    group.add(ped);

    if (i < sequence.length) {
      const tok = makeTokenMesh(sequence[i], 0.92);
      tok.position.set(-5.6, 2.15, zPos);
      group.add(tok);
      spinTokens.push(tok);
    }
  }

  // Answer token pops into the final mystery pedestal once revealed
  const answerMystery = makeTokenMesh(answer, 1.0);
  answerMystery.position.set(-5.6, 2.2, 8.2 - sequence.length * 3.1);
  answerMystery.visible = false;
  group.add(answerMystery);

  const qTex = makeSignTexture('?', '#facc15');
  textures.push(qTex);
  const qBadge = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: qTex, side: THREE.DoubleSide }),
  );
  qBadge.position.set(-5.6, 2.35, 8.2 - sequence.length * 3.1);
  group.add(qBadge);

  // Overhead pattern arch spanning the road lane
  const archMat = new THREE.MeshStandardMaterial({ color: answer.colorHex, roughness: 0.3, metalness: 0.15 });
  for (const sx of [-4.6, 4.6]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.85, 5.2, 0.85), archMat);
    post.position.set(sx, 2.6, 0);
    post.castShadow = true;
    group.add(post);
  }
  const topBar = new THREE.Mesh(
    new THREE.BoxGeometry(10.2, 1.15, 1.2),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4 }),
  );
  topBar.position.set(0, 5.4, 0);
  group.add(topBar);

  const bannerText = isId ? `POLA: ${answer.labelId.toUpperCase()}!` : `NEXT: ${answer.labelEn.toUpperCase()}!`;
  const bannerTex = makeSignTexture(bannerText, answer.colorHex);
  textures.push(bannerTex);
  const signGeo = new THREE.PlaneGeometry(7.6, 1.25);
  for (const zOff of [-0.63, 0.63]) {
    const sign = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: bannerTex }));
    sign.position.set(0, 5.4, zOff);
    if (zOff < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  // Soft translucent finish curtain right across the driving lane that lifts on reveal
  const curtain = new THREE.Mesh(
    new THREE.PlaneGeometry(8.2, 4.2),
    new THREE.MeshStandardMaterial({
      color: answer.colorHex,
      emissive: answer.colorHex,
      emissiveIntensity: 0.32,
      transparent: true,
      opacity: 0.32,
      side: THREE.DoubleSide,
    }),
  );
  curtain.position.set(0, 2.2, 0);
  group.add(curtain);

  const update = (clockSec: number, revealed: boolean) => {
    spinTokens.forEach((tok, idx) => {
      tok.rotation.y = clockSec * 1.8 + idx * 0.6;
      tok.position.y = 2.15 + Math.sin(clockSec * 3.0 + idx) * 0.16;
    });
    qBadge.visible = !revealed;
    qBadge.rotation.y = clockSec * 2.1;
    answerMystery.visible = revealed;
    if (revealed) {
      answerMystery.rotation.y = clockSec * 3.2;
      answerMystery.position.y = 2.25 + Math.sin(clockSec * 5.0) * 0.25;
      curtain.visible = false;
    } else {
      curtain.visible = true;
      (curtain.material as THREE.MeshStandardMaterial).opacity = 0.22 + Math.sin(clockSec * 4) * 0.1;
    }
  };

  const dispose = () => {
    textures.forEach((t) => t.dispose());
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, update, dispose };
}
