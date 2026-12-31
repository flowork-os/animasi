import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

function makeHazardStripeTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(0, 0, 256, 64);
    ctx.fillStyle = '#0f172a';
    for (let x = -64; x < 320; x += 36) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 18, 0);
      ctx.lineTo(x - 14, 64);
      ctx.lineTo(x - 32, 64);
      ctx.closePath();
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  return tex;
}

function buildSqueezeGateTourProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_squeeze_gate';
  const textures: THREE.CanvasTexture[] = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.58, roughness: 0.36 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });
  const hazardTex = makeHazardStripeTex();
  textures.push(hazardTex);
  const hazardMat = new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.42 });

  // Outer gantry pillars kept strictly outside the lane (±5.6m)
  for (const sx of [-5.6, 5.6]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.5, 1.4), footingMat);
    foot.position.set(sx, 0.25, 0);
    group.add(foot);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.75, 6.2, 0.85), steelMat);
    pillar.position.set(sx, 3.3, 0);
    pillar.castShadow = true;
    group.add(pillar);
  }
  const topBeam = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.72, 0.9), steelMat);
  topBeam.position.set(0, 6.2, 0);
  group.add(topBeam);

  // Animated hydraulic jaws (side squeeze panels) & top limiter bar
  const jawGeo = new THREE.BoxGeometry(1.35, 3.6, 0.65);
  const leftJaw = new THREE.Mesh(jawGeo, hazardMat);
  leftJaw.position.set(-4.35, 1.9, 0);
  leftJaw.castShadow = true;
  group.add(leftJaw);

  const rightJaw = new THREE.Mesh(jawGeo, hazardMat);
  rightJaw.position.set(4.35, 1.9, 0);
  rightJaw.castShadow = true;
  group.add(rightJaw);

  const topBar = new THREE.Mesh(new THREE.BoxGeometry(9.6, 0.62, 0.68), hazardMat);
  topBar.position.set(0, 4.3, 0);
  group.add(topBar);

  // Beacon lamp (cyan/amber while checking -> emerald green when open!)
  const beaconMat = new THREE.MeshStandardMaterial({
    color: '#06b6d4',
    emissive: '#06b6d4',
    emissiveIntensity: 0.9,
    roughness: 0.2,
  });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.45, 12, 10), beaconMat);
  beacon.position.set(0, 7.05, 0.25);
  group.add(beacon);

  const label = `${isId ? 'BISA LEWAT?' : 'WILL IT FIT?'} ${spec.dropLabel ?? ''}`.trim();
  const signTex = makeBatch1BannerTex(label, '#0e7490', '#fef08a');
  textures.push(signTex);
  for (const sz of [-0.48, 0.48]) {
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 1.45),
      new THREE.MeshBasicMaterial({ map: signTex }),
    );
    sign.position.set(0, 6.2, sz);
    if (sz < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  let openBlend = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const checking = phase === 'squeeze_countdown';
      const passed = phase === 'squeeze_pass' || completed;
      const targetOpen = passed ? 1 : checking ? 0 : 0.4;
      openBlend += (targetOpen - openBlend) * Math.min(1, dt * 4.5);

      const jawX = 3.25 + openBlend * 1.45 + (checking ? Math.sin(clockSec * 12) * 0.08 : 0);
      leftJaw.position.x = -jawX;
      rightJaw.position.x = jawX;
      topBar.position.y = 3.55 + openBlend * 1.25;

      if (passed) {
        beaconMat.color.set('#34d399');
        beaconMat.emissive.set('#10b981');
        beaconMat.emissiveIntensity = 1.8 + Math.sin(clockSec * 10) * 0.4;
      } else if (checking) {
        const pulse = Math.sin(clockSec * 11) > 0;
        beaconMat.color.set(pulse ? '#facc15' : '#ef4444');
        beaconMat.emissive.set(pulse ? '#facc15' : '#ef4444');
        beaconMat.emissiveIntensity = 1.7;
      } else {
        beaconMat.color.set('#06b6d4');
        beaconMat.emissive.set('#06b6d4');
        beaconMat.emissiveIntensity = 0.7;
      }
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

const DOMINO_COLORS = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];

function buildDominoChainTourProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_domino_chain';
  const textures: THREE.CanvasTexture[] = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.55, roughness: 0.35 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });

  // Single centered overhead truss gantry with legs strictly outside lane (±5.9m)
  for (const sx of [-5.9, 5.9]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), footingMat);
    foot.position.set(sx, 0.22, 0);
    group.add(foot);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.4, 0.65), steelMat);
    col.position.set(sx, 3.3, 0);
    group.add(col);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.55, 0.6), steelMat);
  beam.position.set(0, 6.4, 0);
  group.add(beam);

  const bannerTex = makeBatch1BannerTex(isId ? 'RANTAI DOMINO!' : 'DOMINO CHAIN!', '#b45309', '#fef08a');
  textures.push(bannerTex);
  for (const sz of [-0.36, 0.36]) {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(9.6, 1.35),
      new THREE.MeshBasicMaterial({ map: bannerTex }),
    );
    face.position.set(0, 6.4, sz);
    if (sz < 0) face.rotation.y = Math.PI;
    group.add(face);
  }

  // Row of 6 glossy oversized dominoes lining the right shoulder (x = 4.05m) so the car drives cleanly past
  const count = spec.plankCount ?? 6;
  const pipMat = new THREE.MeshBasicMaterial({ color: '#ffffff' });
  const pipGeo = new THREE.SphereGeometry(0.11, 8, 6);
  const dominoPivots: Array<{ pivot: THREE.Group; fallAngle: number }> = [];

  for (let i = 0; i < count; i += 1) {
    const pivot = new THREE.Group();
    pivot.position.set(4.05, 0, 5.0 - i * 1.95);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 2.75, 0.42),
      new THREE.MeshStandardMaterial({
        color: DOMINO_COLORS[i % DOMINO_COLORS.length],
        roughness: 0.28,
        metalness: 0.12,
      }),
    );
    slab.position.y = 1.38;
    slab.castShadow = true;
    pivot.add(slab);

    // Classic white center divider line & pips on front face
    const div = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.08, 0.44), pipMat);
    div.position.y = 1.38;
    pivot.add(div);
    for (const py of [0.8, 1.95]) {
      const pip = new THREE.Mesh(pipGeo, pipMat);
      pip.position.set(0, py, 0.22);
      pivot.add(pip);
    }

    group.add(pivot);
    dominoPivots.push({ pivot, fallAngle: 0 });
  }

  // Golden mini target pyramid at the end of the domino chain
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#facc15',
    emissive: '#eab308',
    emissiveIntensity: 0.35,
    metalness: 0.65,
    roughness: 0.22,
  });
  const cubeGeo = new THREE.BoxGeometry(0.76, 0.76, 0.76);
  const pyramidCubes: Array<{ mesh: THREE.Mesh; basePos: THREE.Vector3; scatterDir: THREE.Vector3 }> = [];
  const rows = [
    [0, 1, 2],
    [0.5, 1.5],
    [1],
  ];
  rows.forEach((cols, rIdx) => {
    cols.forEach((cx) => {
      const mesh = new THREE.Mesh(cubeGeo, goldMat);
      const bx = 4.05 + (cx - 1) * 0.82;
      const by = 0.38 + rIdx * 0.78;
      const bz = -6.7;
      mesh.position.set(bx, by, bz);
      mesh.castShadow = true;
      group.add(mesh);
      pyramidCubes.push({
        mesh,
        basePos: new THREE.Vector3(bx, by, bz),
        scatterDir: new THREE.Vector3((cx - 1) * 2.1 + 0.4, 1.4 + rIdx * 0.8, -2.4 - rIdx * 0.5),
      });
    });
  });

  let cascade = 0;
  let burst = 0;
  return {
    group,
    update: (_clockSec, phase, completed, dt) => {
      if (phase === 'domino_cascading') {
        cascade = Math.min(1, cascade + dt * 0.4);
      } else if (phase === 'domino_done' || completed) {
        cascade = 1;
        burst = Math.min(1, burst + dt * 1.4);
      } else {
        cascade = 0;
        burst = 0;
      }

      dominoPivots.forEach((d, idx) => {
        const local = Math.min(1, Math.max(0, cascade * (count + 0.8) - idx * 0.85));
        const eased = local * local * (3 - 2 * local);
        const target = -eased * 1.24;
        d.fallAngle += (target - d.fallAngle) * Math.min(1, dt * 14);
        d.pivot.rotation.x = d.fallAngle;
      });

      pyramidCubes.forEach((p, idx) => {
        p.mesh.position.set(
          p.basePos.x + p.scatterDir.x * burst,
          Math.max(0.38, p.basePos.y + p.scatterDir.y * burst - burst * burst * 2.2),
          p.basePos.z + p.scatterDir.z * burst,
        );
        p.mesh.rotation.set(burst * (idx + 1) * 1.3, burst * 2.1, burst * (idx % 2 === 0 ? 1.5 : -1.5));
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

function buildFragileBridgeTourProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_fragile_bridge';
  const textures: THREE.CanvasTexture[] = [];

  const steelMat = new THREE.MeshStandardMaterial({ color: '#0f172a', metalness: 0.55, roughness: 0.38 });
  const footingMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.85 });

  // Single centered overhead gantry with legs strictly outside lane (±6.1m)
  for (const sx of [-6.1, 6.1]) {
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.45, 1.3), footingMat);
    foot.position.set(sx, 0.22, 0);
    group.add(foot);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 6.4, 0.65), steelMat);
    col.position.set(sx, 3.3, 0);
    group.add(col);
  }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(12.8, 0.55, 0.6), steelMat);
  beam.position.set(0, 6.4, 0);
  group.add(beam);

  const bannerTex = makeBatch1BannerTex(isId ? 'JEMBATAN RAPUH!' : 'FRAGILE BRIDGE!', '#0f766e', '#fef08a');
  textures.push(bannerTex);
  for (const sz of [-0.36, 0.36]) {
    const face = new THREE.Mesh(
      new THREE.PlaneGeometry(9.8, 1.35),
      new THREE.MeshBasicMaterial({ map: bannerTex }),
    );
    face.position.set(0, 6.4, sz);
    if (sz < 0) face.rotation.y = Math.PI;
    group.add(face);
  }

  // Shallow water strip beneath the bridge
  const waterMat = new THREE.MeshStandardMaterial({
    color: '#0284c7',
    emissive: '#0369a1',
    emissiveIntensity: 0.2,
    roughness: 0.16,
    metalness: 0.22,
    transparent: true,
    opacity: 0.84,
  });
  const water = new THREE.Mesh(new THREE.BoxGeometry(10.8, 0.12, 12.2), waterMat);
  water.position.set(0, 0.04, 0);
  group.add(water);

  // 5 numbered wooden planks that wobble and drop into the water behind the car
  const count = spec.plankCount ?? 5;
  const plankMat = new THREE.MeshStandardMaterial({ color: '#b45309', roughness: 0.82 });
  const railMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.45 });
  const planks: Array<{ mesh: THREE.Group; baseZ: number; dropProgress: number }> = [];

  for (let i = 0; i < count; i += 1) {
    const pz = 4.6 - i * 2.3;
    const pGroup = new THREE.Group();
    pGroup.position.set(0, 0.28, pz);
    const slab = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.28, 1.92), plankMat);
    slab.castShadow = true;
    slab.receiveShadow = true;
    pGroup.add(slab);
    for (const sx of [-3.3, 3.3]) {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.46, 1.94), railMat);
      curb.position.set(sx, 0.16, 0);
      pGroup.add(curb);
    }
    group.add(pGroup);
    planks.push({ mesh: pGroup, baseZ: pz, dropProgress: 0 });
  }

  let progress = 0;
  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      if (phase === 'fragile_crossing') {
        progress = Math.min(1, progress + dt * 0.44);
      } else if (phase === 'fragile_done' || completed) {
        progress = 1;
      } else {
        progress = 0;
      }

      water.position.y = 0.04 + Math.sin(clockSec * 4.5) * 0.025;
      planks.forEach((p, idx) => {
        const local = Math.min(1, Math.max(0, progress * (count + 0.6) - idx * 0.88));
        p.dropProgress += (local - p.dropProgress) * Math.min(1, dt * 10);
        const wobble = phase === 'fragile_crossing' && p.dropProgress > 0.02 && p.dropProgress < 0.75
          ? Math.sin(clockSec * 28 + idx) * 0.08
          : 0;
        p.mesh.position.set(0, 0.28 - p.dropProgress * 0.56, p.baseZ);
        p.mesh.rotation.set(p.dropProgress * (idx % 2 === 0 ? 0.22 : -0.2), 0, wobble + p.dropProgress * (idx % 2 === 0 ? 0.16 : -0.14));
      });
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildBatch3eProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle | null {
  if (spec.kind === 'squeeze_gate') return buildSqueezeGateTourProp(spec, isId);
  if (spec.kind === 'domino_chain') return buildDominoChainTourProp(spec, isId);
  if (spec.kind === 'fragile_bridge') return buildFragileBridgeTourProp(spec, isId);
  return null;
}
