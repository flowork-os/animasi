import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';

export interface Batch1PropHandle {
  group: THREE.Group;
  update: (clockSec: number, phase: string, completed: boolean, dt: number) => void;
  dispose: () => void;
}

export function makeBatch1BannerTex(text: string, bg: string, fg = '#ffffff'): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = fg;
    ctx.font = '900 46px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text.slice(0, 18), 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function disposeBatch1Group(group: THREE.Group, textures: THREE.CanvasTexture[]): void {
  textures.forEach((t) => t.dispose());
  group.traverse((obj) => {
    if (obj instanceof THREE.Mesh) {
      obj.geometry.dispose();
      if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
      else obj.material.dispose();
    }
  });
}

export function buildColorSplashProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_color_splash';
  const textures: THREE.CanvasTexture[] = [];
  const col = spec.colorHex ?? '#fb7185';
  const pMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.25 });
  const wMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3 });

  for (const sx of [-4.2, 4.2]) {
    const pil = new THREE.Mesh(new THREE.BoxGeometry(0.95, 5.2, 2.0), pMat);
    pil.position.set(sx, 2.6, 0);
    pil.castShadow = true;
    group.add(pil);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.6, 1.0, 2.2), wMat);
  beam.position.set(0, 5.4, 0);
  beam.castShadow = true;
  group.add(beam);

  const label = isId ? `CAT ${spec.colorNameId ?? ''}`.toUpperCase() : `PAINT ${spec.colorNameEn ?? ''}`.toUpperCase();
  const signTex = makeBatch1BannerTex(label.trim(), col);
  textures.push(signTex);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  for (const zOff of [-1.14, 1.14]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 1.25), signMat);
    sign.position.set(0, 5.4, zOff);
    if (zOff < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  const pad = new THREE.Mesh(
    new THREE.PlaneGeometry(7.2, 7.2),
    new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.2, transparent: true, opacity: 0.55 }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.y = 0.08;
  group.add(pad);

  const drops: THREE.Mesh[] = [];
  const dGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const dMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.6 });
  for (let i = 0; i < 8; i += 1) {
    const d = new THREE.Mesh(dGeo, dMat);
    d.position.set((i - 3.5) * 0.9, 2.8 + (i % 2) * 0.9, 0);
    group.add(d);
    drops.push(d);
  }

  return {
    group,
    update: (clockSec, phase) => {
      const active = phase === 'color_splashing';
      (pad.material as THREE.MeshStandardMaterial).emissiveIntensity = active ? 0.85 : 0.22;
      drops.forEach((d, idx) => {
        const speed = active ? 6.5 : 1.5;
        d.position.y = 1.6 + ((clockSec * speed + idx * 0.55) % 3.2);
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildGarageMatchProp(spec: TourMomentSpec): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_garage_match';
  const textures: THREE.CanvasTexture[] = [];
  const choices = spec.choices ?? [];
  const winnerBeads: THREE.Mesh[] = [];

  choices.slice(0, 3).forEach((ch, idx) => {
    const zOff = (idx - 1) * 4.4;
    const bay = new THREE.Group();
    bay.position.set(7.4, 0, zOff);
    bay.rotation.y = -Math.PI / 2;
    const wall = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 3.2, 2.2),
      new THREE.MeshStandardMaterial({ color: ch.colorHex, roughness: 0.35, metalness: 0.1 }),
    );
    wall.position.y = 1.6;
    wall.castShadow = true;
    bay.add(wall);
    const roof = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.45, 2.6), new THREE.MeshStandardMaterial({ color: '#f8fafc' }));
    roof.position.y = 3.35;
    bay.add(roof);
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 12, 10),
      new THREE.MeshStandardMaterial({
        color: ch.isCorrect ? '#fde047' : '#334155',
        emissive: ch.isCorrect ? '#facc15' : '#000000',
        emissiveIntensity: ch.isCorrect ? 0.35 : 0,
      }),
    );
    beacon.position.set(0, 4.1, 0);
    bay.add(beacon);
    if (ch.isCorrect) winnerBeads.push(beacon);
    group.add(bay);
  });

  return {
    group,
    update: (clockSec, phase, completed) => {
      const done = phase === 'garage_done' || completed;
      for (const b of winnerBeads) {
        (b.material as THREE.MeshStandardMaterial).emissiveIntensity = done ? 1.4 + Math.sin(clockSec * 10) * 0.4 : 0.2;
        b.position.y = 4.1 + (done ? Math.abs(Math.sin(clockSec * 5)) * 0.55 : 0);
      }
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildTrafficLightProp(): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_traffic_light';
  const textures: THREE.CanvasTexture[] = [];

  const poleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.4, metalness: 0.35 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 6.2, 10), poleMat);
  pole.position.set(4.5, 3.1, 0);
  group.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.32, 0.32), poleMat);
  arm.position.set(2.0, 5.9, 0);
  group.add(arm);

  const housing = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.7, 0.9), new THREE.MeshStandardMaterial({ color: '#0f172a' }));
  housing.position.set(0, 5.3, 0);
  group.add(housing);

  const redMat = new THREE.MeshStandardMaterial({ color: '#ef4444', emissive: '#ef4444', emissiveIntensity: 0.2 });
  const yelMat = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.1 });
  const grnMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#22c55e', emissiveIntensity: 0.15 });
  const bulbGeo = new THREE.SphereGeometry(0.32, 12, 10);
  [redMat, yelMat, grnMat].forEach((m, i) => {
    const b = new THREE.Mesh(bulbGeo, m);
    b.position.set(0, 6.1 - i * 0.8, 0.42);
    group.add(b);
  });

  const stopLine = new THREE.Mesh(new THREE.PlaneGeometry(7.5, 0.65), new THREE.MeshBasicMaterial({ color: '#ffffff' }));
  stopLine.rotation.x = -Math.PI / 2;
  stopLine.position.set(0, 0.08, 1.4);
  group.add(stopLine);

  return {
    group,
    update: (_clockSec, phase, completed) => {
      const isRed = phase === 'light_red';
      const isGreen = phase === 'light_green' || completed;
      redMat.emissiveIntensity = isRed ? 2.2 : 0.1;
      yelMat.emissiveIntensity = !isRed && !isGreen ? 1.2 : 0.08;
      grnMat.emissiveIntensity = isGreen ? 2.2 : 0.1;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}
