import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { createGuitarProp } from '../props/guitar/index.ts';

export interface SoloBatch3PropsHost {
  update: (
    action: VClipAction, timeSec: number, lt: number, propColor: string | undefined,
    hasHand: boolean, localHand: THREE.Vector3,
  ) => boolean;
  dispose: () => void;
}

function buildLantern(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.14, 0.36, 12),
    new THREE.MeshStandardMaterial({ color: '#ffedd5', emissive: '#f59e0b', emissiveIntensity: 1.75, roughness: 0.45 }),
  );
  const cap = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.016, 8, 16), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.6 }));
  cap.rotation.x = Math.PI * 0.5; cap.position.y = 0.18;
  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.016, 8, 16), new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.6 }));
  rim.rotation.x = Math.PI * 0.5; rim.position.y = -0.18;
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.085, 8, 6), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
  glow.position.y = -0.05;
  const light = new THREE.PointLight('#fbbf24', 3.6, 5.5);
  light.position.y = -0.04;
  g.add(body, cap, rim, glow, light);
  return g;
}

function buildStoneKit(): { stone: THREE.Mesh; rings: THREE.Mesh[] } {
  const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.055, 0), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92 }));
  const rings = [0, 1, 2].map(() => {
    const r = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.22, 24),
      new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.65, side: THREE.DoubleSide }),
    );
    r.rotation.x = -Math.PI * 0.5; r.position.set(0, 0.025, 2.25);
    return r;
  });
  return { stone, rings };
}

function buildPaperPlane(): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.55, side: THREE.DoubleSide });
  const body = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 3), mat);
  body.rotation.x = Math.PI * 0.5; body.scale.set(1.25, 1.0, 0.28);
  g.add(body);
  return g;
}

/**
 * Modular Batch 3 solo-memory prop bundle: release_lantern, throw_stone, play_guitar_solo, paper_plane.
 */
export function createSoloBatch3Props(root: THREE.Group): SoloBatch3PropsHost {
  const lantern = buildLantern();
  const stoneKit = buildStoneKit();
  const plane = buildPaperPlane();
  const guitar = createGuitarProp('#b45309');
  const objs: THREE.Object3D[] = [lantern, stoneKit.stone, ...stoneKit.rings, plane, guitar.group];
  root.add(...objs);

  const hideAll = () => { for (const o of objs) o.visible = false; };

  const update = (
    action: VClipAction, timeSec: number, lt: number, propColor: string | undefined,
    hasHand: boolean, localHand: THREE.Vector3,
  ): boolean => {
    hideAll();
    if (action === 'release_lantern') {
      lantern.visible = true;
      if (lt < 1.65) {
        const lift = Math.min(1, Math.max(0, (lt - 0.45) / 1.15));
        lantern.position.set(-0.14, 1.08 + lift * 0.40, 0.54);
      } else {
        const fly = lt - 1.65;
        const rise = Math.min(0.85, fly * 0.24) + Math.max(0, fly - 3.5) * 0.08;
        lantern.position.set(-0.14 + Math.sin(fly * 0.75) * 0.22, 1.48 + rise, 0.54 + Math.min(0.65, fly * 0.16));
      }
      lantern.rotation.y = timeSec * 0.45;
      return true;
    }
    if (action === 'throw_stone') {
      if (lt < 0.7 && hasHand) {
        stoneKit.stone.visible = true; stoneKit.stone.position.copy(localHand);
      } else if (lt < 1.35) {
        const p = Math.min(1, Math.max(0, (lt - 0.7) / 0.65));
        stoneKit.stone.visible = true;
        stoneKit.stone.position.set(0.18 * (1 - p), 1.18 * (1 - p) + Math.sin(p * Math.PI) * 0.75, 0.2 + p * 2.05);
      } else {
        const rT = lt - 1.35;
        stoneKit.rings.forEach((ring, i) => {
          const age = rT - i * 0.42;
          ring.visible = age >= 0 && age < 2.2;
          if (ring.visible) {
            ring.scale.setScalar(0.5 + age * 2.1);
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 0.65 * (1 - age / 2.2));
          }
        });
      }
      return true;
    }
    if (action === 'play_guitar_solo') {
      guitar.setColor(propColor || '#b45309');
      guitar.group.visible = true;
      guitar.group.position.set(0.02, 1.04 + Math.sin(timeSec * 3.6) * 0.014, 0.22);
      guitar.group.rotation.set(0.08, 0.06, -0.78 + Math.sin(timeSec * 7.2) * 0.04);
      return true;
    }
    if (action === 'paper_plane') {
      plane.visible = true;
      if (lt < 0.75) {
        if (hasHand) plane.position.copy(localHand); else plane.position.set(0.24, 1.38, 0.22);
        plane.rotation.set(-0.15, 0, 0);
      } else {
        const f = lt - 0.75;
        plane.position.set(0.24 + Math.sin(f * 1.4) * 0.35, 1.38 + f * 0.42 - Math.sin(f * 2.1) * 0.08, 0.22 + f * 2.15);
        plane.rotation.set(-0.18 + Math.sin(f * 2.1) * 0.08, Math.sin(f * 1.4) * 0.16, Math.cos(f * 1.4) * 0.22);
      }
      return true;
    }
    return false;
  };

  return {
    update,
    dispose: () => {
      guitar.dispose();
      [lantern, stoneKit.stone, ...stoneKit.rings, plane].forEach(disposeObject3D);
    },
  };
}
