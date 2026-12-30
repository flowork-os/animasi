import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import type { DetectedSockets } from '../../sim/pluggable.ts';
import { normalizeAndGroundGroup } from './socketsAndNormalize.ts';

export function getMimeForExt(path: string): string {
  const ext = path.split('.').pop()?.toLowerCase() ?? '';
  if (ext === 'png') return 'image/png';
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg';
  if (ext === 'webp') return 'image/webp';
  if (ext === 'bin') return 'application/octet-stream';
  if (ext === 'gltf') return 'model/gltf+json';
  if (ext === 'glb') return 'model/gltf-binary';
  return 'application/octet-stream';
}

export function createZipLoadingManager(blobUrls: Map<string, string>): THREE.LoadingManager {
  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    if (!url || url.startsWith('data:') || url.startsWith('blob:')) return url;
    const clean = decodeURIComponent(url).replace(/\\/g, '/').replace(/^\.\//, '');
    const lower = clean.toLowerCase();
    for (const [entryPath, blobUrl] of blobUrls.entries()) {
      const eLower = entryPath.toLowerCase();
      if (eLower === lower || eLower.endsWith('/' + lower)) return blobUrl;
    }
    const base = lower.split('/').pop() ?? lower;
    for (const [entryPath, blobUrl] of blobUrls.entries()) {
      const eBase = entryPath.toLowerCase().split('/').pop() ?? '';
      if (eBase === base) return blobUrl;
    }
    return url;
  });
  return manager;
}

export function wrapLoaderError(err: unknown, ext: string): Error {
  const msg = err instanceof Error ? err.message : String(err ?? '');
  if (/draco|KHR_draco/i.test(msg)) {
    return new Error('Model GLB/glTF memakai kompresi Draco yang belum didukung. Ekspor ulang tanpa Draco atau gunakan OBJ/FBX.');
  }
  if (/meshopt|EXT_meshopt/i.test(msg)) {
    return new Error('Model memakai kompresi Meshopt yang belum didukung. Ekspor ulang tanpa kompresi.');
  }
  if (/404|Failed to fetch|Unexpected token/i.test(msg) && ext === 'gltf') {
    return new Error('File .gltf membutuhkan file .bin dan tekstur pendukung. Kemas semua file dalam 1 arsip .ZIP atau ekspor sebagai .GLB.');
  }
  return new Error(`Gagal membaca file 3D (.${ext.toUpperCase()}): ${msg || 'Format tidak valid atau rusak.'}`);
}

export async function parseSingleModelBuffer(
  ext: string,
  buffer: ArrayBuffer,
  baseName: string,
  targetMaxDim: number,
  forwardYawDeg = 0,
  manager?: THREE.LoadingManager,
  mtlText?: string,
): Promise<{
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}> {
  try {
    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader(manager);
      const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>((resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      });
      const norm = normalizeAndGroundGroup(gltf.scene, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: gltf.animations ?? [] };
    }
    if (ext === 'obj') {
      const text = new TextDecoder().decode(buffer);
      const objLoader = new OBJLoader(manager);
      if (mtlText) {
        const mtlLoader = new MTLLoader(manager);
        const materials = mtlLoader.parse(mtlText, '');
        materials.preload();
        objLoader.setMaterials(materials);
      }
      const obj = objLoader.parse(text);
      const norm = normalizeAndGroundGroup(obj, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: [] };
    }
    if (ext === 'fbx') {
      const obj = new FBXLoader(manager).parse(buffer, '');
      const anims = ((obj as unknown as { animations?: THREE.AnimationClip[] }).animations ?? []);
      const norm = normalizeAndGroundGroup(obj, targetMaxDim, forwardYawDeg);
      return { ...norm, animations: anims };
    }
    throw new Error(`Format "${ext || baseName}" belum didukung. Gunakan GLB, glTF, OBJ, FBX, atau ZIP.`);
  } catch (err) {
    throw wrapLoaderError(err, ext || baseName);
  }
}
