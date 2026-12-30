import * as THREE from 'three';
import { sampleSpellingPath, type SpellingLayout } from '../../sim/spelling.ts';
import type { SceneObject, TerrainState } from '../../sim/types.ts';
import { buildSceneObjectRig, type ModelRig } from '../models.ts';

export interface SpellingLetterRigItem {
  rig: ModelRig;
  x: number;
  y: number;
  z: number;
  color: string;
  letter: string;
  fly: {
    vx: number;
    vy: number;
    vz: number;
    yOff: number;
    spinX: number;
    spinZ: number;
    active: boolean;
    hideAt: number;
  } | null;
}

export interface SpellingLanePropsInput {
  layout: SpellingLayout;
  terrainState: TerrainState;
  objs: SceneObject[];
  spellingGroup: THREE.Group;
  spellingGuideArrows: { mesh: THREE.Object3D; baseY: number; phase: number }[];
  spellingLetterRigs: SpellingLetterRigItem[];
  sampleWorldGround: (t: TerrainState, objs: SceneObject[], x: number, z: number) => number;
}

export function populateSpellingLaneProps(input: SpellingLanePropsInput): THREE.Mesh {
  const {
    layout,
    terrainState,
    objs,
    spellingGroup,
    spellingGuideArrows,
    spellingLetterRigs,
    sampleWorldGround,
  } = input;

  const sampleCount = Math.min(180, Math.max(80, Math.round(layout.totalDriveDist / 2.2)));
  const curvePts: THREE.Vector3[] = [];
  for (let i = 0; i <= sampleCount; i++) {
    const d = (i / sampleCount) * layout.totalDriveDist;
    const sp = sampleSpellingPath(layout, d);
    const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
    curvePts.push(new THREE.Vector3(sp.x, gy + 0.48, sp.z));
  }
  const smoothCurve = new THREE.CatmullRomCurve3(curvePts, false, 'centripetal', 0.4);
  const tubeGeo = new THREE.TubeGeometry(smoothCurve, sampleCount, 0.34, 6, false);
  const tubeMat = new THREE.MeshStandardMaterial({
    color: '#38bdf8',
    emissive: '#0ea5e9',
    emissiveIntensity: 0.75,
    roughness: 0.25,
    transparent: true,
    opacity: 0.78,
  });
  spellingGroup.add(new THREE.Mesh(tubeGeo, tubeMat));

  const arrowGeo = new THREE.ConeGeometry(0.68, 1.45, 4);
  arrowGeo.rotateX(-Math.PI / 2);
  const arrowMat = new THREE.MeshStandardMaterial({
    color: '#fde047',
    emissive: '#f59e0b',
    emissiveIntensity: 0.85,
    roughness: 0.2,
  });
  const orbGeo = new THREE.SphereGeometry(0.32, 10, 8);
  for (let d = 6; d < layout.totalDriveDist - 3; d += 11) {
    const sp = sampleSpellingPath(layout, d);
    const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
    if (layout.letters.some((ln) => Math.abs(ln.distAlongPath - d) < 5.5)) continue;
    const arrow = new THREE.Mesh(arrowGeo, arrowMat);
    arrow.position.set(sp.x, gy + 1.05, sp.z);
    arrow.rotation.y = sp.rotationY;
    spellingGroup.add(arrow);
    spellingGuideArrows.push({ mesh: arrow, baseY: gy + 1.05, phase: d * 0.25 });

    const rX = Math.cos(sp.rotationY);
    const rZ = -Math.sin(sp.rotationY);
    const sideColor =
      layout.letters[Math.floor(d / 35) % layout.letters.length]?.color ?? '#facc15';
    const orbMat = new THREE.MeshBasicMaterial({ color: sideColor, transparent: true, opacity: 0.85 });
    for (const side of [-4.6, 4.6]) {
      const ox = sp.x + rX * side;
      const oz = sp.z + rZ * side;
      const ogy = sampleWorldGround(terrainState, objs, ox, oz);
      const orb = new THREE.Mesh(orbGeo, orbMat);
      orb.position.set(ox, ogy + 0.72, oz);
      spellingGroup.add(orb);
      spellingGuideArrows.push({ mesh: orb, baseY: ogy + 0.72, phase: d * 0.22 + side });
    }
  }

  const gateGeo = new THREE.TorusGeometry(5.8, 0.26, 10, 28);
  for (let i = 0; i < layout.letters.length - 1; i++) {
    const midDist = (layout.letters[i].distAlongPath + layout.letters[i + 1].distAlongPath) * 0.5;
    const sp = sampleSpellingPath(layout, midDist);
    const gy = sampleWorldGround(terrainState, objs, sp.x, sp.z);
    const gateMat = new THREE.MeshStandardMaterial({
      color: layout.letters[i + 1].color,
      emissive: layout.letters[i + 1].color,
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.35,
    });
    const gate = new THREE.Mesh(gateGeo, gateMat);
    gate.position.set(sp.x, gy + 4.8, sp.z);
    gate.rotation.y = sp.rotationY;
    spellingGroup.add(gate);
  }

  layout.letters.forEach((node) => {
    const gy = sampleWorldGround(terrainState, objs, node.x, node.z);
    const fakeObj: SceneObject = {
      id: `spell_${layout.word}_${node.index}`,
      name: `Letter ${node.letter}`,
      assetId: 'letter_block',
      category: 'dekorasi',
      interaction: 'destructible',
      position: { x: node.x, y: gy, z: node.z },
      rotationY: node.headingRotY,
      scale: 1.45,
      color: node.color,
      decalText: node.letter,
      visible: true,
      waypoints: [],
      halfExtents: { x: 0.95, y: 0.95, z: 0.95 },
      mass: 50,
      maxSpeed: 0,
    };
    const rig = buildSceneObjectRig(fakeObj);
    rig.root.position.set(node.x, gy + 0.12, node.z);
    rig.root.rotation.y = node.headingRotY;
    rig.root.scale.setScalar(1.45);
    spellingGroup.add(rig.root);
    spellingLetterRigs.push({
      rig,
      x: node.x,
      y: gy + 0.08,
      z: node.z,
      color: node.color,
      letter: node.letter,
      fly: null,
    });
  });

  const targetRing = new THREE.Mesh(
    new THREE.RingGeometry(2.6, 3.55, 32),
    new THREE.MeshBasicMaterial({
      color: '#fde047',
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.94,
    }),
  );
  targetRing.rotation.x = -Math.PI / 2;
  if (layout.letters[0]) {
    const y0 = spellingLetterRigs[0]?.y ?? 0;
    targetRing.position.set(layout.letters[0].x, y0 + 0.22, layout.letters[0].z);
  }
  spellingGroup.add(targetRing);
  return targetRing;
}
