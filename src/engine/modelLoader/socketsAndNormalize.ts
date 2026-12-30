import * as THREE from 'three';
import { classifySocketName, type DetectedSockets } from '../../sim/pluggable.ts';

export function detectModelSockets(root: THREE.Object3D): DetectedSockets {
  const sockets: DetectedSockets = {
    wheels: [],
    propellers: [],
    headlights: [],
    taillights: [],
    lamps: [],
    other: [],
  };
  sockets.wheelNames = sockets.wheels;
  sockets.propellerNames = sockets.propellers;
  sockets.headlightNames = sockets.headlights;
  sockets.taillightNames = sockets.taillights;
  sockets.lampNames = sockets.lamps;
  const seen = new Set<string>();
  root.traverse((child) => {
    if (!child.name || seen.has(child.name)) return;
    const kind = classifySocketName(child.name);
    if (kind) {
      seen.add(child.name);
      sockets[kind].push(child.name);
    }
  });
  return sockets;
}

export function normalizeAndGroundGroup(
  raw: THREE.Object3D,
  targetMaxDim: number,
  forwardYawDeg = 0,
): {
  group: THREE.Group;
  halfExtents: { x: number; y: number; z: number };
  sockets: DetectedSockets;
  socketSummary: string[];
} {
  const wrap = new THREE.Group();
  let meshCount = 0;

  raw.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      meshCount += 1;
      const mesh = child as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (!mesh.material) {
        mesh.material = new THREE.MeshStandardMaterial({
          color: 0xcbd5e1,
          roughness: 0.65,
          metalness: 0.1,
        });
      }
      if (mesh.geometry && !mesh.geometry.attributes.normal) {
        mesh.geometry.computeVertexNormals();
      }
    }
  });

  if (meshCount === 0) {
    throw new Error('File 3D tidak memiliki mesh/geometri yang dapat ditampilkan.');
  }

  // Apply facing correction before grounding & centering
  if (forwardYawDeg) {
    raw.rotation.y += (forwardYawDeg * Math.PI) / 180;
  }

  raw.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(raw);
  const size = new THREE.Vector3();
  const center = new THREE.Vector3();
  box.getSize(size);
  box.getCenter(center);

  const rawMax = Math.max(size.x, size.y, size.z);
  const validBounds =
    Number.isFinite(rawMax) &&
    rawMax > 0.0001 &&
    Number.isFinite(center.x) &&
    Number.isFinite(center.y) &&
    Number.isFinite(center.z);
  if (validBounds) {
    const scale = targetMaxDim / rawMax;
    raw.scale.multiplyScalar(scale);
    raw.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
  }

  wrap.add(raw);
  wrap.updateMatrixWorld(true);
  const finalBox = new THREE.Box3().setFromObject(wrap);
  const finalSize = new THREE.Vector3();
  finalBox.getSize(finalSize);

  const sockets = detectModelSockets(wrap);
  const socketSummary: string[] = [
    ...sockets.wheels,
    ...sockets.propellers,
    ...sockets.headlights,
    ...sockets.taillights,
    ...sockets.lamps,
  ];

  return {
    group: wrap,
    halfExtents: {
      x: Math.max(0.4, Number.isFinite(finalSize.x) ? finalSize.x * 0.5 : 2),
      y: Math.max(0.4, Number.isFinite(finalSize.y) ? finalSize.y * 0.5 : 2),
      z: Math.max(0.4, Number.isFinite(finalSize.z) ? finalSize.z * 0.5 : 2),
    },
    sockets,
    socketSummary,
  };
}
