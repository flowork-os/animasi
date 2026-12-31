import * as THREE from 'three';
import type { ConvoyOrderItem } from '../../sim/convoyOrder/index.ts';

export interface ConvoyWagonEntry {
  item: ConvoyOrderItem;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  blockTex: THREE.CanvasTexture;
}

function createTokenTexture(item: ConvoyOrderItem): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = item.accentHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.fillStyle = item.colorHex;
  ctx.fillRect(14, 14, 228, 228);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 10;
  ctx.strokeRect(16, 16, 224, 224);

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = item.token.length > 1 ? '900 128px sans-serif' : '900 156px sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.fillText(item.token, 132, 138);
  ctx.fillStyle = '#ffffff';
  ctx.fillText(item.token, 128, 132);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Builds one colorful numbered/lettered train wagon that waits on open terrain
 * with a glowing vertical beacon when it is the active target, then rolls behind the leader.
 */
export function buildConvoyWagon(item: ConvoyOrderItem): ConvoyWagonEntry {
  const group = new THREE.Group();
  group.name = `convoy_wagon_${item.index}_${item.token}`;

  const chassisMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65, metalness: 0.25 });
  const hitchMat = new THREE.MeshStandardMaterial({ color: '#fbbf24', roughness: 0.35, metalness: 0.45 });
  const wheelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85, metalness: 0.08 });
  const ringMat = new THREE.MeshBasicMaterial({ color: item.colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.88 });
  const beaconMat = new THREE.MeshBasicMaterial({
    color: '#fde047',
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const bed = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.38, 3.25), chassisMat);
  bed.position.set(0, 0.72, 0);
  const hitch = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, 1.35), hitchMat);
  hitch.position.set(0, 0.72, -2.05);
  group.add(bed, hitch);

  const wheels: THREE.Mesh[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.32, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const wx of [-1.38, 1.38]) {
    for (const wz of [-0.95, 0.95]) {
      const w = new THREE.Mesh(wheelGeo, wheelMat);
      w.position.set(wx, 0.46, wz);
      group.add(w);
      wheels.push(w);
    }
  }

  const blockTex = createTokenTexture(item);
  const faceMat = new THREE.MeshBasicMaterial({ map: blockTex });
  const cube = new THREE.Mesh(new THREE.BoxGeometry(2.25, 2.25, 2.25), [
    faceMat, faceMat, faceMat, chassisMat, faceMat, faceMat,
  ]);
  cube.position.set(0, 2.02, 0);
  group.add(cube);

  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(1.9, 2.6, 28), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(0, 0.14, 0);
  group.add(ringMesh);

  const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 2.15, 11.5, 16, 1, true), beaconMat);
  beaconMesh.position.set(0, 6.2, 0);
  beaconMesh.visible = false;
  group.add(beaconMesh);

  return { item, group, wheels, ringMesh, beaconMesh, blockTex };
}
