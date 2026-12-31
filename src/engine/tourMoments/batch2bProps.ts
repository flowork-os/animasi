import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { disposeBatch1Group, makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';

export function buildCraneDropProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_crane_drop';
  const textures: THREE.CanvasTexture[] = [];
  const yellowMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.35, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5, metalness: 0.3 });

  // Tower mast on the side of the track so the driving lane stays wide open
  const base = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.8, 2.6), darkMat);
  base.position.set(-6.2, 0.4, 0);
  group.add(base);
  const mast = new THREE.Mesh(new THREE.BoxGeometry(1.1, 10.6, 1.1), yellowMat);
  mast.position.set(-6.2, 5.7, 0);
  mast.castShadow = true;
  group.add(mast);

  // Horizontal jib boom reaching cleanly over the center of the route
  const jib = new THREE.Mesh(new THREE.BoxGeometry(11.4, 0.72, 0.9), yellowMat);
  jib.position.set(-2.4, 10.8, 0);
  jib.castShadow = true;
  group.add(jib);
  const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.2, 1.3), darkMat);
  counterWeight.position.set(-8.0, 10.6, 0);
  group.add(counterWeight);

  // Flashing amber warning beacon on top of tower
  const beaconMat = new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.9 });
  const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), beaconMat);
  beacon.position.set(-6.2, 11.45, 0);
  group.add(beacon);

  // Hanging cable + colorful labeled cargo block
  const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1, 8), darkMat);
  cable.position.set(0, 7.2, 0);
  group.add(cable);

  const blockColor = spec.colorHex ?? '#3b82f6';
  const blockGroup = new THREE.Group();
  const blockMesh = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 2.2, 2.2),
    new THREE.MeshStandardMaterial({ color: blockColor, roughness: 0.3, metalness: 0.1 }),
  );
  blockMesh.castShadow = true;
  blockGroup.add(blockMesh);

  const label = spec.dropLabel ?? (isId ? 'A' : 'A');
  const labelTex = makeBatch1BannerTex(label, blockColor, '#ffffff');
  textures.push(labelTex);
  const faceMat = new THREE.MeshBasicMaterial({ map: labelTex });
  for (const [x, z, ry] of [[0, 1.12, 0], [0, -1.12, Math.PI], [1.12, 0, Math.PI / 2], [-1.12, 0, -Math.PI / 2]] as const) {
    const face = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 1.75), faceMat);
    face.position.set(x, 0, z);
    face.rotation.y = ry;
    blockGroup.add(face);
  }
  blockGroup.position.set(0, 7.5, 0);
  group.add(blockGroup);

  // Target landing ring on the ground
  const pad = new THREE.Mesh(
    new THREE.RingGeometry(1.4, 2.1, 24),
    new THREE.MeshBasicMaterial({ color: '#facc15', side: THREE.DoubleSide }),
  );
  pad.rotation.x = -Math.PI / 2;
  pad.position.set(0, 0.06, 0);
  group.add(pad);

  const bannerTex = makeBatch1BannerTex(isId ? 'DEREK BALOK' : 'CRANE DROP', '#b45309', '#fef08a');
  textures.push(bannerTex);
  const banner = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 1.0), new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }));
  banner.position.set(-2.4, 12.1, 0);
  group.add(banner);

  let dropProg = 0;

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const dropping = phase === 'crane_dropping';
      const landed = phase === 'crane_landed' || completed;
      if (dropping) dropProg = Math.min(1, dropProg + dt * 0.42);
      else if (landed) dropProg = 1;
      else dropProg = 0;

      const blockY = landed
        ? 1.15 + Math.sin(clockSec * 3.2) * 0.08
        : 7.8 - dropProg * 6.65;
      blockGroup.position.y = blockY;
      blockGroup.position.x = landed ? 3.2 : 0; // Slide aside cleanly once landed so vehicle never clips
      blockGroup.rotation.y = dropping ? clockSec * 1.4 : Math.sin(clockSec * 1.5) * 0.12;
      const topY = 10.5;
      const cabLen = Math.max(0.5, topY - (blockY + 1.05));
      cable.visible = !landed;
      cable.scale.y = cabLen;
      cable.position.y = topY - cabLen * 0.5;
      beaconMat.emissiveIntensity = dropping ? (Math.sin(clockSec * 14) > 0 ? 2.5 : 0.3) : 0.7;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildPitStopRefuelProp(_spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_pit_stop_refuel';
  const textures: THREE.CanvasTexture[] = [];

  const redMat = new THREE.MeshStandardMaterial({ color: '#dc2626', roughness: 0.32, metalness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.4 });
  const darkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 });

  // Open pit-lane canopy overhead
  for (const sx of [-4.8, 4.8]) {
    for (const sz of [-2.4, 2.4]) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 4.9, 10), whiteMat);
      col.position.set(sx, 2.45, sz);
      col.castShadow = true;
      group.add(col);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(11.2, 0.95, 6.2), redMat);
  roof.position.set(0, 5.15, 0);
  roof.castShadow = true;
  group.add(roof);

  const signTex = makeBatch1BannerTex(isId ? 'PIT STOP ENERGI' : 'PIT STOP REFUEL', '#991b1b', '#fef08a');
  textures.push(signTex);
  const sMat = new THREE.MeshBasicMaterial({ map: signTex });
  for (const sz of [-3.12, 3.12]) {
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 1.0), sMat);
    sign.position.set(0, 5.15, sz);
    if (sz < 0) sign.rotation.y = Math.PI;
    group.add(sign);
  }

  // Side fuel/energy dispenser + tire stack
  const pump = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 1.1), new THREE.MeshStandardMaterial({ color: '#0ea5e9', roughness: 0.3 }));
  pump.position.set(-5.8, 1.3, 0);
  group.add(pump);

  const tireMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.85 });
  for (let i = 0; i < 3; i += 1) {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.22, 8, 16), tireMat);
    tire.rotation.x = Math.PI / 2;
    tire.position.set(5.9, 0.24 + i * 0.44, 0);
    group.add(tire);
  }

  // Glowing overhead energy gauge bar
  const barBg = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.65, 0.3), darkMat);
  barBg.position.set(0, 4.1, 2.85);
  group.add(barBg);
  const barMat = new THREE.MeshStandardMaterial({ color: '#22c55e', emissive: '#16a34a', emissiveIntensity: 0.8 });
  const barFill = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.45, 0.36), barMat);
  barFill.position.set(0, 4.1, 2.85);
  group.add(barFill);

  let fillProg = 0;

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const servicing = phase === 'pit_servicing';
      const ready = phase === 'pit_ready' || completed;
      if (servicing) fillProg = Math.min(1, fillProg + dt * 0.42);
      else if (ready) fillProg = 1;
      else fillProg = 0.08;

      barFill.scale.x = Math.max(0.06, fillProg);
      barFill.position.x = -3.0 + barFill.scale.x * 3.0;
      barMat.color.set(ready ? '#34d399' : servicing ? '#facc15' : '#38bdf8');
      barMat.emissive.set(ready ? '#10b981' : servicing ? '#eab308' : '#0284c7');
      barMat.emissiveIntensity = ready ? 1.8 : 0.9 + Math.sin(clockSec * 10) * 0.3;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}

export function buildTunnelSurpriseProp(spec: TourMomentSpec, isId: boolean): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_tunnel_surprise';
  const textures: THREE.CanvasTexture[] = [];
  const surpriseHex = spec.colorHex ?? '#a855f7';

  // Dark arched tunnel shell along Z axis (cars enter +Z, exit -Z)
  const archGeo = new THREE.CylinderGeometry(4.4, 4.4, 11.2, 24, 1, true, 0, Math.PI);
  const archMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.7, side: THREE.DoubleSide });
  const arch = new THREE.Mesh(archGeo, archMat);
  arch.rotation.z = Math.PI / 2;
  arch.rotation.y = Math.PI / 2;
  arch.position.set(0, 0.05, 0);
  group.add(arch);

  // Entrance mystery neon ring ('?') & exit surprise color ring
  const entryRingMat = new THREE.MeshStandardMaterial({ color: '#a855f7', emissive: '#9333ea', emissiveIntensity: 1.1 });
  const entryRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.34, 12, 32, Math.PI), entryRingMat);
  entryRing.position.set(0, 0.05, 5.6);
  group.add(entryRing);

  const exitRingMat = new THREE.MeshStandardMaterial({ color: surpriseHex, emissive: surpriseHex, emissiveIntensity: 1.1 });
  const exitRing = new THREE.Mesh(new THREE.TorusGeometry(4.4, 0.34, 12, 32, Math.PI), exitRingMat);
  exitRing.position.set(0, 0.05, -5.6);
  group.add(exitRing);

  const qTex = makeBatch1BannerTex(isId ? '??? KEJUTAN ???' : '??? SURPRISE ???', '#4c1d95', '#fef08a');
  textures.push(qTex);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 1.15), new THREE.MeshBasicMaterial({ map: qTex, side: THREE.DoubleSide }));
  sign.position.set(0, 5.2, 5.65);
  group.add(sign);

  // Ceiling neon chase lights inside the tunnel
  const strips: THREE.MeshStandardMaterial[] = [];
  const stripColors = ['#f43f5e', '#facc15', '#22c55e', '#38bdf8', '#a855f7'];
  for (let i = 0; i < 5; i += 1) {
    const sm = new THREE.MeshStandardMaterial({ color: stripColors[i], emissive: stripColors[i], emissiveIntensity: 0.25 });
    const strip = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.18, 0.45), sm);
    strip.position.set(0, 4.15, 4.0 - i * 2.0);
    group.add(strip);
    strips.push(sm);
  }

  return {
    group,
    update: (clockSec, phase, completed) => {
      const inside = phase === 'tunnel_inside';
      const revealed = phase === 'tunnel_reveal' || completed;
      strips.forEach((sm, idx) => {
        if (inside) {
          const wave = Math.sin(clockSec * 12 - idx * 1.1) > 0;
          sm.emissiveIntensity = wave ? 2.8 : 0.3;
        } else if (revealed) {
          sm.emissiveIntensity = 1.6;
        } else {
          sm.emissiveIntensity = 0.25 + Math.sin(clockSec * 3 + idx) * 0.15;
        }
      });
      entryRingMat.emissiveIntensity = inside ? 2.2 : 0.9;
      exitRingMat.emissiveIntensity = revealed ? 2.8 : 1.0;
    },
    dispose: () => disposeBatch1Group(group, textures),
  };
}
