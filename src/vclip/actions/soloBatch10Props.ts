import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch10PropsHost {
  update: (action: VClipAction, t: number, lt: number, propColor?: string) => boolean;
  dispose: () => void;
}

function grp(objs: THREE.Object3D[]) {
  const g = new THREE.Group(); g.add(...objs); return g;
}

/**
 * Fase 12 Categories G & H solo prop packs (calm/nostalgic & hope/rising).
 */
export function createSoloBatch10Props(root: THREE.Group): SoloBatch10PropsHost {
  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.8 });
  const metal = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.65, roughness: 0.35 });
  const colorMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.45 });

  // G1. play_vinyl
  const vTable = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.72, 0.56), wood); vTable.position.set(0, 0.36, 0.48);
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.015, 20), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.25 }));
  disc.position.set(0, 0.74, 0.48);
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.24), metal); arm.position.set(0.22, 0.77, 0.44);
  const vinyl = grp([vTable, disc, arm]);

  // G2. brew_pourover
  const bTable = vTable.clone();
  const dripper = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.12, 10), new THREE.MeshStandardMaterial({ color: '#f8fafc' })); dripper.position.set(0, 0.84, 0.46); dripper.rotation.x = Math.PI;
  const kettle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.16, 10), metal); kettle.position.set(0.18, 0.98, 0.46); kettle.rotation.z = 0.55;
  const steam = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35 }));
  const pour = grp([bTable, dripper, kettle, steam]);

  // G3. light_candle
  const cTable = vTable.clone();
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.35 })); jar.position.set(0, 0.78, 0.46);
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.09, 8), new THREE.MeshBasicMaterial({ color: '#fbbf24' })); flame.position.set(0, 0.89, 0.46);
  const cLight = new THREE.PointLight('#fbbf24', 0, 6); cLight.position.set(0, 0.95, 0.46);
  const candle = grp([cTable, jar, flame, cLight]);

  // G4. read_hammock
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.5, 8), wood); postL.position.set(-1.1, 0.75, 0);
  const postR = postL.clone(); postR.position.x = 1.1;
  const cloth = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.06, 0.72), colorMat); cloth.position.set(0, 0.62, 0);
  const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 0.3), new THREE.MeshStandardMaterial({ color: '#fef3c7' })); book.position.set(0, 1.18, 0.24);
  const hammock = grp([postL, postR, cloth, book]);

  // G5. fly_kite_solo
  const kite = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.82, 4), colorMat); kite.position.set(0.8, 3.6, 0.4); kite.rotation.z = -0.35;
  const str = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 2.7, 6), new THREE.MeshBasicMaterial({ color: '#f8fafc' }));
  str.position.set(0.4, 2.35, 0.3); str.rotation.z = -0.35;
  const soloKite = grp([kite, str]);

  // G6. feed_stray_cat
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.05, 12), colorMat); bowl.position.set(0.12, 0.025, 0.56);
  const catBody = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.85 }));
  catBody.scale.set(1, 0.85, 1.3); catBody.position.set(0.24, 0.14, 0.78);
  const catHead = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.85 }));
  catHead.position.set(0.24, 0.26, 0.68);
  const strayCat = grp([bowl, catBody, catHead]);

  // G7. dip_feet_water
  const dock = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 0.9), wood); dock.position.set(0, 0.22, -0.05);
  const ripple = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.24, 18), new THREE.MeshBasicMaterial({ color: '#e0f2fe', transparent: true, opacity: 0.6, side: THREE.DoubleSide }));
  ripple.rotation.x = -Math.PI * 0.5; ripple.position.set(0, 0.02, 0.56);
  const dipWater = grp([dock, ripple]);

  // H1. open_gate_out
  const gateP = new THREE.Group(); gateP.position.set(-0.56, 0, 0.56);
  const gPanel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.15, 0.06), colorMat); gPanel.position.set(0.56, 0.58, 0);
  gateP.add(gPanel);

  // H2. climb_rooftop_stairs
  const rStairs = new THREE.Group();
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.16, 0.36), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 }));
    st.position.set(0, 0.08 + i * 0.16, i * 0.34); rStairs.add(st);
  }
  const doorGlow = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.0), new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.65, side: THREE.DoubleSide }));
  doorGlow.position.set(0, 1.75, 1.9); rStairs.add(doorGlow);

  // H3. tag_suitcase
  const sCase = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 0.24), colorMat); sCase.position.set(0.22, 0.31, 0.42);
  const tag = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.02), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
  tag.position.set(0.22, 0.46, 0.55);
  const tagCase = grp([sCase, tag]);

  // H4. stand_boat_bow
  const bow = new THREE.Mesh(new THREE.ConeGeometry(1.1, 2.2, 4), new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.5 }));
  bow.rotation.x = Math.PI * 0.5; bow.position.set(0, 0.18, 0.45); bow.scale.set(1, 1, 0.35);

  // H5. turn_on_lamp
  const lTable = vTable.clone();
  const lShade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 12), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0 }));
  lShade.position.set(0.22, 1.12, 0.46);
  const lLight = new THREE.PointLight('#fbbf24', 0, 8); lLight.position.set(0.22, 1.1, 0.46);
  const lampKit = grp([lTable, lShade, lLight]);

  const all: THREE.Object3D[] = [vinyl, pour, candle, hammock, soloKite, strayCat, dipWater, gateP, rStairs, tagCase, bow, lampKit];
  root.add(...all);

  return {
    update: (action, t, lt, propColor) => {
      for (const o of all) o.visible = false;
      colorMat.color.set(propColor || '#f59e0b');

      if (action === 'play_vinyl') { disc.rotation.y = lt > 0.8 ? lt * 3.2 : 0; arm.rotation.y = Math.min(1, Math.max(0, (lt - 0.3) / 0.8)) * 0.25; vinyl.visible = true; return true; }
      if (action === 'brew_pourover') { steam.position.set(0, 0.9 + (t * 0.35) % 0.4, 0.46); pour.visible = true; return true; }
      if (action === 'light_candle') { const on = lt >= 0.95 ? 1 : 0; flame.visible = on > 0; cLight.intensity = on * 10; candle.visible = true; return true; }
      if (action === 'read_hammock') { cloth.rotation.x = Math.sin(t * 1.1) * 0.08; hammock.visible = true; return true; }
      if (action === 'fly_kite_solo') { kite.position.y = 3.6 + Math.sin(t * 2.1) * 0.22; soloKite.visible = true; return true; }
      if (action === 'feed_stray_cat') { catHead.position.y = 0.24 - Math.min(1, Math.max(0, (lt - 0.8) / 0.8)) * 0.08; strayCat.visible = true; return true; }
      if (action === 'dip_feet_water') { ripple.scale.setScalar(0.8 + (t * 0.7) % 1.4); dipWater.visible = true; return true; }
      if (action === 'open_gate_out') { gateP.rotation.y = Math.min(1, Math.max(0, (lt - 0.2) / 1.0)) * 1.2; gateP.visible = true; return true; }
      if (action === 'climb_rooftop_stairs') { rStairs.visible = true; return true; }
      if (action === 'tag_suitcase') { tag.visible = lt >= 0.9; tagCase.visible = true; return true; }
      if (action === 'stand_boat_bow') { bow.visible = true; return true; }
      if (action === 'turn_on_lamp') { const on = lt >= 0.65 ? Math.min(1, (lt - 0.65) / 0.3) : 0; lShade.material.emissiveIntensity = on * 2.2; lLight.intensity = on * 14; lampKit.visible = true; return true; }
      return false;
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
