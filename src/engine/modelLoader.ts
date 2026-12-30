import * as THREE from 'three';
import JSZip from 'jszip';
import type { DetectedSockets } from '../sim/pluggable.ts';
import { createZipLoadingManager, getMimeForExt, parseSingleModelBuffer } from './modelLoader/zipAndParse.ts';

export interface CachedCustomModelEntry {
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}

export interface LoadedCustomModel {
  key: string;
  name: string;
  format: string;
  group: THREE.Group;
  animations: THREE.AnimationClip[];
  sockets: DetectedSockets;
  socketSummary: string[];
  halfExtents: { x: number; y: number; z: number };
}

const modelCache = new Map<string, CachedCustomModelEntry>();

export function hasCachedCustomModel(key: string): boolean {
  return modelCache.has(key);
}

export function removeCachedCustomModel(key: string): void {
  modelCache.delete(key);
}

export function getCachedCustomModelEntry(key: string): CachedCustomModelEntry | null {
  const src = modelCache.get(key);
  if (!src) return null;
  return {
    group: src.group.clone(true),
    animations: src.animations,
    sockets: src.sockets,
    socketSummary: src.socketSummary,
    halfExtents: { ...src.halfExtents },
  };
}

export function getCachedCustomModel(key: string): THREE.Group | null {
  return getCachedCustomModelEntry(key)?.group ?? null;
}

export async function loadCustomModelFromBuffer(
  fileName: string,
  buffer: ArrayBuffer,
  options: {
    key?: string;
    targetMaxDim?: number;
    forwardYawDeg?: number;
  } = {},
): Promise<LoadedCustomModel> {
  const targetMaxDim = options.targetMaxDim ?? 6.0;
  const forwardYawDeg = options.forwardYawDeg ?? 0;
  const nameLower = fileName.toLowerCase();
  const ext = nameLower.split('.').pop() ?? '';
  if (!['glb', 'gltf', 'obj', 'fbx', 'zip'].includes(ext)) {
    throw new Error(`Format ".${ext || 'tidak dikenal'}" tidak didukung. Pilih file GLB, glTF, OBJ, FBX, atau ZIP.`);
  }
  if (buffer.byteLength === 0) {
    throw new Error('File 3D kosong (0 byte).');
  }

  const key = options.key ?? `custom_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  let result: Awaited<ReturnType<typeof parseSingleModelBuffer>>;
  let usedFormat = ext.toUpperCase();

  if (ext === 'zip') {
    const zip = await JSZip.loadAsync(buffer);
    const allFiles = Object.keys(zip.files).filter((p) => !zip.files[p].dir && !p.includes('__MACOSX'));
    const candidates = allFiles.filter((p) => /\.(glb|gltf|obj|fbx)$/i.test(p));
    if (candidates.length === 0) {
      throw new Error('Arsip ZIP tidak berisi file GLB, glTF, OBJ, atau FBX.');
    }

    const blobUrls = new Map<string, string>();
    for (const p of allFiles) {
      if (/\.(png|jpg|jpeg|webp|bin|bmp|tga)$/i.test(p)) {
        const buf = await zip.files[p].async('arraybuffer');
        const blob = new Blob([buf], { type: getMimeForExt(p) });
        blobUrls.set(p.replace(/\\/g, '/'), URL.createObjectURL(blob));
      }
    }

    candidates.sort((a, b) => {
      const rank = (s: string) =>
        s.toLowerCase().endsWith('.glb')
          ? 0
          : s.toLowerCase().endsWith('.gltf')
            ? 1
            : s.toLowerCase().endsWith('.fbx')
              ? 2
              : 3;
      return rank(a) - rank(b);
    });

    const chosen = candidates[0];
    const innerExt = chosen.split('.').pop()?.toLowerCase() ?? 'glb';
    usedFormat = `ZIP/${innerExt.toUpperCase()}`;

    let mtlText: string | undefined;
    if (innerExt === 'obj') {
      const mtlPath = allFiles.find((p) => p.toLowerCase().endsWith('.mtl'));
      if (mtlPath) {
        mtlText = await zip.files[mtlPath].async('string');
      }
    }

    const manager = createZipLoadingManager(blobUrls);
    const innerBuf = await zip.files[chosen].async('arraybuffer');
    result = await parseSingleModelBuffer(innerExt, innerBuf, chosen, targetMaxDim, forwardYawDeg, manager, mtlText);
  } else {
    result = await parseSingleModelBuffer(ext, buffer, fileName, targetMaxDim, forwardYawDeg);
  }

  modelCache.set(key, {
    group: result.group.clone(true),
    animations: result.animations,
    sockets: result.sockets,
    socketSummary: result.socketSummary,
    halfExtents: { ...result.halfExtents },
  });

  return {
    key,
    name: fileName.replace(/\.(glb|gltf|obj|fbx|zip)$/i, ''),
    format: usedFormat,
    group: result.group,
    animations: result.animations,
    sockets: result.sockets,
    socketSummary: result.socketSummary,
    halfExtents: result.halfExtents,
  };
}

export async function loadCustomModelFile(
  file: File,
  targetMaxDim = 6.0,
  forwardYawDeg = 0,
): Promise<LoadedCustomModel> {
  const buffer = await file.arrayBuffer();
  return loadCustomModelFromBuffer(file.name, buffer, { targetMaxDim, forwardYawDeg });
}
