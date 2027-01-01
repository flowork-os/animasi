import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch9PropsHost {
  update: (action: VClipAction, t: number, lt: number, propColor?: string) => boolean;
  dispose: () => void;
}

function grp(objs: THREE.Object3D[]) {
  const g = new THREE.Group(); g.add(...objs); return g;
}

/**
 * Fase 12 Categories E & F solo prop packs (melancholic & conflict burst).
 */
export function createSoloBatch9Props(root: THREE.Group): SoloBatch9PropsHost {
  const dark = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.6, metalness: 0.45 });
  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
  const accent = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.55 });

  // E1. wait_bus_rain
  const bRoof = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.08, 1.8), dark); bRoof.position.set(0, 2.25, -0.15);
  const bBench = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.42, 1.35), wood); bBench.position.set(0, 0.21, 0);
  const bus = new THREE.Mesh(new THREE.BoxGeometry(1.8, 1.9, 4.2), new THREE.MeshBasicMaterial({ color: '#334155', transparent: true, opacity: 0.72 }));
  bus.position.set(2.8, 1.05, 0);
  const busRain = grp([bRoof, bBench, bus]);

  // E2. foggy_window_write
  const fogPane = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.25), new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.62, side: THREE.DoubleSide }));
  fogPane.position.set(0, 1.35, 0.46);
  const streak = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.03, 0.02), new THREE.MeshBasicMaterial({ color: '#0f172a' }));
  streak.position.set(0, 1.35, 0.48);
  const foggyWin = grp([fogPane, streak]);

  // E3. cliff_watch
  const rock = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.4, 2.4), new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.95 }));
  rock.position.set(0, -0.18, 0);
  const cRail = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.06), wood); cRail.position.set(0, 0.92, 0.56);
  const cliff = grp([rock, cRail]);

  // E4. wait_phone_call
  const sofa = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.48, 0.72), accent); sofa.position.set(0, 0.24, -0.08);
  const phone = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.16, 0.018), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  phone.position.set(0.18, 1.05, 0.34);
  const waitPhone = grp([sofa, phone]);

  // E5. cold_glass_bar
  const barTop = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.72, 0.56), wood); barTop.position.set(0, 0.36, 0.48);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.14, 10), new THREE.MeshPhysicalMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.55 }));
  glass.position.set(0.08, 0.80, 0.42);
  const coldGlass = grp([barTop, glass]);

  // E6. look_calendar
  const cal = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.48, 0.04), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.85 }));
  cal.position.set(0, 1.12, 0.46);
  const mark = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), new THREE.MeshBasicMaterial({ color: '#ef4444' }));
  mark.position.set(0.06, 1.14, 0.49);
  const calendar = grp([cal, mark]);

  // E7. bridge_night_stand
  const brRail = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.08, 0.08), dark); brRail.position.set(0, 0.96, 0.46);
  const lp1 = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), new THREE.MeshBasicMaterial({ color: '#fde68a' })); lp1.position.set(-1.1, 2.0, 0.46);
  const lp2 = lp1.clone(); lp2.position.x = 1.1;
  const bridge = grp([brRail, lp1, lp2]);

  // F1. toss_phone_bed
  const bed = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.45, 1.0), accent); bed.position.set(0, 0.22, 0.88);
  const tossedPhone = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.18, 0.02), dark);
  const tossPhone = grp([bed, tossedPhone]);

  // F2. push_chair
  const chair = grp([
    new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.45, 0.46), wood),
    (() => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.06), wood); b.position.set(0, 0.46, -0.2); return b; })(),
  ]);
  chair.position.set(0, 0.22, 0.65);

  // F3. crumple_paper
  const paper = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 }));

  // F4. drop_photo_frame
  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.4, 0.03), wood);
  const shards = [0, 1, 2, 3].map((i) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.01, 0.05), new THREE.MeshBasicMaterial({ color: '#bae6fd', transparent: true, opacity: 0.75 }));
    s.position.set((i - 1.5) * 0.12, 0.02, 0.56 + (i % 2) * 0.1);
    return s;
  });
  const photoDrop = grp([frame, ...shards]);

  // F6. grip_fence_rain
  const fence = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.5, 0.04), new THREE.MeshStandardMaterial({ color: '#64748b', wireframe: true }));
  fence.position.set(0, 0.85, 0.46);

  const all: THREE.Object3D[] = [busRain, foggyWin, cliff, waitPhone, coldGlass, calendar, bridge, tossPhone, chair, paper, photoDrop, fence];
  root.add(...all);

  return {
    update: (action, t, lt, propColor) => {
      for (const o of all) o.visible = false;
      if (propColor) accent.color.set(propColor);

      if (action === 'wait_bus_rain') { bus.position.z = -8 + ((t * 4.5) % 16); busRain.visible = true; return true; }
      if (action === 'foggy_window_write') { streak.scale.x = 0.2 + Math.min(1, Math.max(0, (lt - 0.3) / 1.8)) * 0.9; foggyWin.visible = true; return true; }
      if (action === 'cliff_watch') { cliff.visible = true; return true; }
      if (action === 'wait_phone_call') { phone.scale.setScalar(1 + Math.sin(t * 6) * 0.08); waitPhone.visible = true; return true; }
      if (action === 'cold_glass_bar') { coldGlass.visible = true; return true; }
      if (action === 'look_calendar') { calendar.visible = true; return true; }
      if (action === 'bridge_night_stand') { bridge.visible = true; return true; }
      if (action === 'toss_phone_bed') {
        const p = Math.min(1, Math.max(0, (lt - 0.25) / 0.5));
        tossedPhone.position.set(0.18, 1.25 - p * 0.78 + Math.sin(p * Math.PI) * 0.35, 0.35 + p * 0.55);
        tossedPhone.rotation.x = p * Math.PI * 0.5;
        tossPhone.visible = true; return true;
      }
      if (action === 'push_chair') {
        const fall = Math.min(1, Math.max(0, (lt - 0.3) / 0.55));
        chair.rotation.x = fall * Math.PI * 0.48;
        chair.position.set(0, 0.22 - fall * 0.04, 0.65 + fall * 0.35);
        chair.visible = true; return true;
      }
      if (action === 'crumple_paper') {
        const cr = Math.min(1, Math.max(0, (lt - 0.2) / 0.8));
        const dr = Math.min(1, Math.max(0, (lt - 1.15) / 0.5));
        paper.scale.setScalar(1.3 - cr * 0.55);
        paper.position.set(0.06, 1.18 - dr * 1.08, 0.34 + dr * 0.22);
        paper.visible = true; return true;
      }
      if (action === 'drop_photo_frame') {
        const dr = Math.min(1, Math.max(0, (lt - 0.45) / 0.45));
        frame.position.set(0, 1.12 - dr * 1.08, 0.42 + dr * 0.16);
        frame.rotation.x = dr * Math.PI * 0.48;
        shards.forEach((s) => { s.visible = dr >= 0.92; });
        photoDrop.visible = true; return true;
      }
      if (action === 'grip_fence_rain') { fence.visible = true; return true; }
      return false;
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
