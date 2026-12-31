import * as THREE from 'three';

export interface CarWashArchHandle {
  group: THREE.Group;
  brushes: THREE.Object3D[];
  bubbles: Array<{ mesh: THREE.Mesh; baseY: number; phase: number; speed: number }>;
  waterStrip: THREE.Mesh;
  update: (clockSec: number, isActive: boolean, dt: number) => void;
  dispose: () => void;
}

function makeSignTexture(title: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, '#0284c7');
    grad.addColorStop(0.5, '#0ea5e9');
    grad.addColorStop(1, '#06b6d4');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 496, 112);
    ctx.fillStyle = '#ffffff';
    ctx.font = '900 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 66);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function buildCarWashArchProp(title: string): CarWashArchHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_car_wash';

  const pillarMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.25, metalness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.3, metalness: 0.15 });
  const nozzleMat = new THREE.MeshStandardMaterial({ color: '#38bdf8', emissive: '#0284c7', emissiveIntensity: 0.45, roughness: 0.2 });

  // Twin side pillars framing a wide 8.6m drive-through lane
  const pillarGeo = new THREE.BoxGeometry(0.95, 5.4, 2.2);
  for (const sx of [-4.4, 4.4]) {
    const pillar = new THREE.Mesh(pillarGeo, pillarMat);
    pillar.position.set(sx, 2.7, 0);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    group.add(pillar);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.38, 2.45), trimMat);
    cap.position.set(sx, 0.19, 0);
    group.add(cap);
  }

  // Overhead curved wash canopy
  const beam = new THREE.Mesh(new THREE.BoxGeometry(9.9, 1.05, 2.55), trimMat);
  beam.position.set(0, 5.55, 0);
  beam.castShadow = true;
  group.add(beam);

  const roofAccent = new THREE.Mesh(new THREE.BoxGeometry(9.4, 0.32, 2.1), nozzleMat);
  roofAccent.position.set(0, 6.2, 0);
  group.add(roofAccent);

  // Double-sided sign on both front & back so it's readable from any camera angle
  const signTex = makeSignTexture(title);
  const signMat = new THREE.MeshBasicMaterial({ map: signTex });
  const signGeo = new THREE.PlaneGeometry(6.8, 1.35);
  for (const zOff of [-1.31, 1.31]) {
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(0, 5.55, zOff);
    if (zOff < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  // Glowing shallow water wash strip on the road
  const waterStrip = new THREE.Mesh(
    new THREE.PlaneGeometry(7.8, 8.6),
    new THREE.MeshStandardMaterial({
      color: '#38bdf8',
      emissive: '#0284c7',
      emissiveIntensity: 0.25,
      roughness: 0.12,
      metalness: 0.25,
      transparent: true,
      opacity: 0.72,
    }),
  );
  waterStrip.rotation.x = -Math.PI / 2;
  waterStrip.position.y = 0.08;
  group.add(waterStrip);

  // Twin spinning foam brush rollers
  const brushes: THREE.Object3D[] = [];
  const brushMatA = new THREE.MeshStandardMaterial({ color: '#7dd3fc', roughness: 0.65 });
  const brushMatB = new THREE.MeshStandardMaterial({ color: '#f0f9ff', roughness: 0.7 });
  for (const sx of [-3.35, 3.35]) {
    const roller = new THREE.Group();
    roller.position.set(sx, 2.15, 0);
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.2, 10), trimMat);
    roller.add(core);
    for (let i = 0; i < 6; i++) {
      const disc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 0.36, 12),
        i % 2 === 0 ? brushMatA : brushMatB,
      );
      disc.position.y = -1.25 + i * 0.5;
      roller.add(disc);
    }
    group.add(roller);
    brushes.push(roller);
  }

  // Floating decorative soap bubbles
  const bubbles: CarWashArchHandle['bubbles'] = [];
  const bubbleGeo = new THREE.SphereGeometry(0.26, 10, 8);
  const bubbleMat = new THREE.MeshStandardMaterial({
    color: '#e0f2fe',
    emissive: '#7dd3fc',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.78,
    roughness: 0.1,
  });
  for (let i = 0; i < 12; i++) {
    const b = new THREE.Mesh(bubbleGeo, bubbleMat);
    const bx = ((i % 6) - 2.5) * 1.35;
    const bz = (i < 6 ? -1 : 1) * 1.25;
    const baseY = 1.4 + (i % 3) * 1.1;
    b.position.set(bx, baseY, bz);
    b.scale.setScalar(0.65 + (i % 4) * 0.25);
    group.add(b);
    bubbles.push({ mesh: b, baseY, phase: i * 0.85, speed: 1.8 + (i % 3) * 0.45 });
  }

  const update = (clockSec: number, isActive: boolean, dt: number) => {
    const spinSpeed = isActive ? 8.5 : 1.6;
    brushes.forEach((b, idx) => {
      b.rotation.y += (idx === 0 ? spinSpeed : -spinSpeed) * dt;
    });
    const wMat = waterStrip.material as THREE.MeshStandardMaterial;
    wMat.emissiveIntensity = isActive ? 0.65 + Math.sin(clockSec * 9) * 0.2 : 0.2;
    for (const b of bubbles) {
      const amp = isActive ? 0.95 : 0.32;
      b.mesh.position.y = b.baseY + Math.sin(clockSec * b.speed + b.phase) * amp;
    }
  };

  const dispose = () => {
    signTex.dispose();
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
  };

  return { group, brushes, bubbles, waterStrip, update, dispose };
}
