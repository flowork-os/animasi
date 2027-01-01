import * as THREE from 'three';
import {
  getRoadCenterX,
  getRoadHalfWidth,
  type RoadCurveSpec,
  type VClipGroundProfile,
} from '../../sim/vclip/index.ts';
import { computeUvScrollOffset } from '../../sim/vclip/motion.ts';
import { createAsphaltRoadTexture, createCurbBlockTexture } from './surfaceTextures.ts';

export interface CurvedRoadMeshHandle {
  group: THREE.Group;
  applySlot: (curve: RoadCurveSpec, ground: VClipGroundProfile, isDark: boolean, fogHex: string) => void;
  updateScroll: (scrollZ: number) => void;
  dispose: () => void;
}

const ROAD_Z_MIN = -112;
const ROAD_Z_MAX = 32;
const ROAD_SEGMENTS = 96;
const ROAD_LEN = ROAD_Z_MAX - ROAD_Z_MIN;
const TILE_LEN_M = 6.0;

function makeGroundTexture(profile: VClipGroundProfile): THREE.CanvasTexture {
  const s = 256;
  const c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = profile.baseHex;
  ctx.fillRect(0, 0, s, s);
  const accent = new THREE.Color(profile.accentHex);
  const base = new THREE.Color(profile.baseHex);
  const mix = new THREE.Color();

  for (let i = 0; i < 2400; i++) {
    const h1 = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    const h2 = Math.sin(i * 78.233 + 1.7) * 24634.6345;
    const x = (h1 - Math.floor(h1)) * s;
    const y = (h2 - Math.floor(h2)) * s;
    const t = (Math.sin(i * 3.7) * 0.5 + 0.5);
    mix.copy(base).lerp(accent, t * 0.92);
    if (i % 5 === 0) mix.multiplyScalar(0.84);
    ctx.fillStyle = `#${mix.getHexString()}`;
    const sz = profile.kind === 'cobble' ? 10 : profile.kind === 'dirt_trail' ? 5 : 4;
    ctx.fillRect(x, y, sz, profile.kind === 'grass' ? sz + 3 : sz);
  }
  if (profile.kind === 'cobble') {
    ctx.strokeStyle = 'rgba(0,0,0,0.22)';
    ctx.lineWidth = 2;
    for (let y = 0; y < s; y += 32) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y); ctx.stroke();
      const off = (y / 32) % 2 === 0 ? 0 : 16;
      for (let x = off; x < s; x += 32) {
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y + 32); ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(54, 54);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltDashedTexture(isDark: boolean, repeatZ: number): THREE.CanvasTexture {
  const baseTex = createAsphaltRoadTexture(isDark, repeatZ);
  const c = baseTex.image as HTMLCanvasElement;
  const ctx = c.getContext('2d')!;
  const w = c.width;
  const h = c.height;
  // Crisp dashed center divider line down the middle of the asphalt road.
  ctx.fillStyle = isDark ? 'rgba(253, 224, 71, 0.72)' : 'rgba(250, 204, 21, 0.88)';
  ctx.fillRect(w * 0.5 - 4, Math.round(h * 0.14), 8, Math.round(h * 0.42));
  baseTex.needsUpdate = true;
  return baseTex;
}

function buildRibbonGeometry(
  curve: RoadCurveSpec,
  lateralOffsetFn: (hw: number) => [number, number],
  y: number,
  uvRepeatZ: number,
): THREE.BufferGeometry {
  const vertCount = (ROAD_SEGMENTS + 1) * 2;
  const positions = new Float32Array(vertCount * 3);
  const uvs = new Float32Array(vertCount * 2);
  const indices: number[] = [];

  for (let i = 0; i <= ROAD_SEGMENTS; i++) {
    const t = i / ROAD_SEGMENTS;
    const z = ROAD_Z_MIN + t * ROAD_LEN;
    const cx = getRoadCenterX(curve, z);
    const hw = getRoadHalfWidth(curve, z);
    const [leftOff, rightOff] = lateralOffsetFn(hw);
    const vi = i * 2;
    positions[vi * 3] = cx + leftOff;
    positions[vi * 3 + 1] = y;
    positions[vi * 3 + 2] = z;

    positions[(vi + 1) * 3] = cx + rightOff;
    positions[(vi + 1) * 3 + 1] = y;
    positions[(vi + 1) * 3 + 2] = z;

    const v = t * uvRepeatZ;
    uvs[vi * 2] = 0; uvs[vi * 2 + 1] = v;
    uvs[(vi + 1) * 2] = 1; uvs[(vi + 1) * 2 + 1] = v;

    if (i < ROAD_SEGMENTS) {
      const a = vi;
      const b = vi + 1;
      const c = vi + 2;
      const d = vi + 3;
      indices.push(a, c, b, b, c, d);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Builds the Fase 16 flat textured ground (66% band) and curved asphalt road
 * ribbon with center dashes, low shoulder curbs, and horizon fog skirt.
 */
export function createCurvedRoadStage(): CurvedRoadMeshHandle {
  const group = new THREE.Group();
  const groundMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, metalness: 0.02 });
  const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(280, 280), groundMat);
  groundMesh.rotation.x = -Math.PI / 2;
  groundMesh.position.set(0, -0.025, -44);
  groundMesh.receiveShadow = true;
  group.add(groundMesh);

  const roadMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.68, metalness: 0.08 });
  const roadMesh = new THREE.Mesh(new THREE.BufferGeometry(), roadMat);
  roadMesh.receiveShadow = true;
  group.add(roadMesh);

  const curbMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.78, metalness: 0.05 });
  const leftCurb = new THREE.Mesh(new THREE.BufferGeometry(), curbMat);
  const rightCurb = new THREE.Mesh(new THREE.BufferGeometry(), curbMat);
  group.add(leftCurb, rightCurb);

  // Low reflective edge guide posts every 9m outside curb for realistic depth read
  const postsGroup = new THREE.Group();
  const postGeo = new THREE.CylinderGeometry(0.045, 0.055, 0.68, 6);
  const capGeo = new THREE.BoxGeometry(0.08, 0.14, 0.08);
  const postMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', roughness: 0.65, metalness: 0.15 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#ea580c', emissiveIntensity: 0.65 });
  group.add(postsGroup);

  let groundTex: THREE.CanvasTexture | null = null;
  let roadTex: THREE.CanvasTexture | null = null;
  let curbTex: THREE.CanvasTexture | null = null;
  let appliedKey = '';

  let activeCurve: RoadCurveSpec | null = null;
  let postPairs: { left: THREE.Mesh; right: THREE.Mesh; baseZ: number }[] = [];

  const rebuildPosts = (curve: RoadCurveSpec) => {
    activeCurve = curve;
    postPairs = [];
    while (postsGroup.children.length > 0) postsGroup.remove(postsGroup.children[0]);
    for (let z = -92; z <= 18; z += 11) {
      const cx = getRoadCenterX(curve, z);
      const hw = getRoadHalfWidth(curve, z);
      const makePost = (side: -1 | 1) => {
        const post = new THREE.Mesh(postGeo, postMat);
        post.position.set(cx + side * (hw + 0.52), 0.34, z);
        const cap = new THREE.Mesh(capGeo, capMat);
        cap.position.y = 0.24;
        post.add(cap);
        postsGroup.add(post);
        return post;
      };
      postPairs.push({ left: makePost(-1), right: makePost(1), baseZ: z });
    }
  };

  const applySlot = (curve: RoadCurveSpec, ground: VClipGroundProfile, isDark: boolean, fogHex: string) => {
    const key = `${curve.kind}|${curve.amplitudeM.toFixed(2)}|${curve.phaseRad.toFixed(2)}|${curve.wavelengthM.toFixed(1)}|${ground.kind}|${ground.baseHex}|${isDark}|${fogHex}`;
    if (appliedKey === key) return;
    appliedKey = key;

    const repeatZ = Math.round(ROAD_LEN / TILE_LEN_M);
    roadMesh.geometry.dispose();
    roadMesh.geometry = buildRibbonGeometry(curve, (hw) => [-hw, hw], 0.01, repeatZ);
    leftCurb.geometry.dispose();
    leftCurb.geometry = buildRibbonGeometry(curve, (hw) => [-hw - 0.36, -hw], 0.04, repeatZ * 1.4);
    rightCurb.geometry.dispose();
    rightCurb.geometry = buildRibbonGeometry(curve, (hw) => [hw, hw + 0.36], 0.04, repeatZ * 1.4);

    groundTex?.dispose();
    groundTex = makeGroundTexture(ground);
    groundMat.map = groundTex;
    groundMat.roughness = ground.roughness;
    groundMat.metalness = ground.metalness;
    groundMat.needsUpdate = true;

    roadTex?.dispose();
    roadTex = makeAsphaltDashedTexture(isDark, repeatZ);
    roadMat.map = roadTex;
    roadMat.needsUpdate = true;

    curbTex?.dispose();
    curbTex = createCurbBlockTexture(isDark, repeatZ * 2);
    curbMat.map = curbTex;
    curbMat.needsUpdate = true;

    rebuildPosts(curve);
  };

  const updateScroll = (scrollZ: number) => {
    const uvOff = computeUvScrollOffset(scrollZ, TILE_LEN_M);
    if (roadTex) roadTex.offset.y = uvOff;
    if (curbTex) curbTex.offset.y = uvOff * 2;
    // PlaneGeometry rotated -PI/2 around X has +V facing -Z (opposite the road ribbon's +V -> +Z).
    if (groundTex) groundTex.offset.y = -computeUvScrollOffset(scrollZ, 7.8);
    if (activeCurve && postPairs.length > 0) {
      const span = 110;
      for (const p of postPairs) {
        const z = (((p.baseZ + scrollZ + 92) % span) + span) % span - 92;
        const cx = getRoadCenterX(activeCurve, z);
        const hw = getRoadHalfWidth(activeCurve, z);
        p.left.position.set(cx - (hw + 0.52), 0.34, z);
        p.right.position.set(cx + (hw + 0.52), 0.34, z);
      }
    }
  };

  const dispose = () => {
    groundTex?.dispose(); roadTex?.dispose(); curbTex?.dispose();
    roadMesh.geometry.dispose(); leftCurb.geometry.dispose(); rightCurb.geometry.dispose();
    groundMesh.geometry.dispose(); postGeo.dispose(); capGeo.dispose();
    groundMat.dispose(); roadMat.dispose(); curbMat.dispose(); postMat.dispose(); capMat.dispose();
  };

  return { group, applySlot, updateScroll, dispose };
}
