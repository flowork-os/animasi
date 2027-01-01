import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch10PropsHost {
  update: (action: VClipAction, anchors: VClipStageAnchors, t: number, lt: number, propColor?: string) => void;
  dispose: () => void;
}

function makeSimple(objs: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group(); g.add(...objs); return g;
}

export function createDuoBatch10Props(root: THREE.Group): DuoBatch10PropsHost {
  const metal = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.65, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.75, roughness: 0.25 });
  const wood = new THREE.MeshStandardMaterial({ color: '#78350f', roughness: 0.82 });
  const colorMat = new THREE.MeshStandardMaterial({ color: '#ec4899', roughness: 0.45 });

  // B. Romantic props
  const earphone = makeSimple([
    new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.56), new THREE.MeshBasicMaterial({ color: '#f8fafc' })),
    (() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: '#f8fafc' })); b.position.z = -0.26; return b; })(),
    (() => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), new THREE.MeshStandardMaterial({ color: '#f8fafc' })); b.position.z = 0.26; return b; })(),
  ]);
  earphone.position.y = 1.48;

  const lockRail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 2.2), metal); lockRail.position.set(-0.52, 0.96, 0);
  const padlock = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), gold); padlock.position.set(-0.52, 0.86, 0);
  const loveLock = makeSimple([lockRail, padlock]);

  const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.2, 8), wood); branch.rotation.x = Math.PI * 0.5; branch.position.set(-0.42, 1.85, 0);
  const rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.02), colorMat); rib1.position.set(-0.42, 1.66, -0.18);
  const rib2 = rib1.clone(); rib2.position.z = 0.18;
  const wishRibbon = makeSimple([branch, rib1, rib2]);

  const poleL = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.6, 8), wood); poleL.position.set(-0.9, 1.3, -1.2);
  const poleR = poleL.clone(); poleR.position.z = 1.2;
  const stringDance = makeSimple([poleL, poleR]);
  for (let i = -3; i <= 3; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshBasicMaterial({ color: '#fef08a' }));
    b.position.set(-0.9, 2.5 - Math.abs(i) * 0.06, i * 0.34); stringDance.add(b);
  }

  const mat = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.04, 1.8), new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.9 }));
  mat.position.y = 0.02;
  const meteor = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.04, 0.04), new THREE.MeshBasicMaterial({ color: '#fef9c3' }));
  meteor.position.set(-2.5, 4.2, 0); meteor.rotation.z = -0.35;
  const meteorShower = makeSimple([mat, meteor]);

  const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.48, 0.24), colorMat); jacket.position.set(0, 1.22, 0.24);
  const sandPad = new THREE.Mesh(new THREE.CircleGeometry(1.1, 16), new THREE.MeshStandardMaterial({ color: '#fde68a', roughness: 0.95 }));
  sandPad.rotation.x = -Math.PI * 0.5; sandPad.position.set(-0.4, 0.02, 0);
  const heart = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 8, 16), new THREE.MeshStandardMaterial({ color: '#92400e', roughness: 0.9 }));
  heart.rotation.x = -Math.PI * 0.5; heart.position.set(-0.4, 0.04, 0);
  const drawSand = makeSimple([sandPad, heart]);

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.46, 12), new THREE.MeshBasicMaterial({ color: '#fb923c' }));
  lantern.position.set(-0.35, 1.45, 0);

  // C. Conflict props
  const rTable = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.72, 0.9), wood); rTable.position.set(0, 0.36, 0);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.015, 8, 16), gold); ring.position.set(0, 0.85, 0);
  const throwRing = makeSimple([rTable, ring]);

  const dFrame = new THREE.Mesh(new THREE.BoxGeometry(0.16, 2.2, 1.15), metal); dFrame.position.set(0, 1.1, 0);
  const dPivot = new THREE.Group(); dPivot.position.set(0, 0, -0.52);
  const dLeaf = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.1, 1.04), colorMat); dLeaf.position.set(0, 1.05, 0.52);
  dPivot.add(dLeaf);
  const doorApart = makeSimple([dFrame, dPivot]);

  const droppedUmb = new THREE.Mesh(new THREE.ConeGeometry(0.55, 0.38, 10), colorMat);
  droppedUmb.position.set(0.25, 0.24, 0); droppedUmb.rotation.z = 1.2;

  const lampStand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.75, 8), metal); lampStand.position.set(-0.52, 0.88, -0.52);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#fbbf24', emissiveIntensity: 1.6 }));
  lampBulb.position.set(-0.52, 1.82, -0.52);
  const lampLight = new THREE.PointLight('#fbbf24', 12, 8); lampLight.position.copy(lampBulb.position);
  const turnOffLight = makeSimple([lampStand, lampBulb, lampLight]);

  // D. Support & farewell props
  const tDoor = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.1, 1.1), new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.5 }));
  tDoor.position.set(-0.55, 1.05, 0);
  const gateP = new THREE.Group(); gateP.position.set(0, 0, -0.58);
  const gPanel = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.15, 1.16), colorMat); gPanel.position.set(0, 0.58, 0.58);
  gateP.add(gPanel);
  const walkGate = makeSimple([gateP]);

  const stairs = new THREE.Group();
  for (let i = 0; i < 3; i++) {
    const step = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.22, 1.8), new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.9 }));
    step.position.set(-0.2 + i * 0.42, 0.11 + i * 0.22, 0); stairs.add(step);
  }
  const b1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), colorMat); b1.position.set(-0.2, 1.6, -0.28);
  const b2 = b1.clone(); b2.position.z = 0.28;
  const balloons = makeSimple([b1, b2]);

  const all: THREE.Object3D[] = [earphone, loveLock, wishRibbon, stringDance, meteorShower, jacket, drawSand, lantern, throwRing, doorApart, droppedUmb, turnOffLight, tDoor, walkGate, stairs, balloons];
  root.add(...all);

  return {
    update: (action, anchors, t, lt, propColor) => {
      for (const o of all) o.visible = false;
      colorMat.color.set(propColor || '#ec4899');
      const ax = anchors.actorOrigin.x;
      const az = anchors.actorOrigin.z;
      const sy = anchors.sidewalkY;
      const show = (o: THREE.Object3D) => { o.position.set(ax, sy, az); o.visible = true; };

      if (action === 'duo_share_earphone') show(earphone);
      else if (action === 'duo_love_lock') { padlock.position.y = 0.98 - Math.min(1, Math.max(0, (lt - 0.3) / 0.9)) * 0.12; show(loveLock); }
      else if (action === 'duo_wish_ribbon') { rib1.rotation.z = Math.sin(t * 2.2) * 0.12; rib2.rotation.z = Math.cos(t * 2.0) * 0.12; show(wishRibbon); }
      else if (action === 'duo_string_dance') show(stringDance);
      else if (action === 'duo_meteor_shower') { const p = (t * 0.55) % 1; meteor.position.set(-3 + p * 6, 4.8 - p * 2.2, -1); show(meteorShower); }
      else if (action === 'duo_share_jacket') { jacket.position.set(ax, sy + 1.18 + Math.min(1, Math.max(0, (lt - 0.25) / 0.9)) * 0.04, 0.24); jacket.visible = true; }
      else if (action === 'duo_draw_sand') { heart.scale.setScalar(0.3 + Math.min(1, Math.max(0, (lt - 0.2) / 1.5)) * 0.7); show(drawSand); }
      else if (action === 'duo_release_lantern') { const rise = Math.max(0, lt - 1.15); lantern.position.set(ax - 0.35, sy + 1.35 + rise * 1.15, 0); lantern.visible = true; }
      else if (action === 'duo_throw_ring') { const drop = Math.min(1, Math.max(0, (lt - 0.3) / 0.5)); ring.position.set(0, 1.25 - drop * 0.48, 0.25 - drop * 0.25); show(throwRing); }
      else if (action === 'duo_door_apart') { dPivot.rotation.y = (1 - Math.min(1, Math.max(0, (lt - 0.35) / 1.1))) * 1.15; show(doorApart); }
      else if (action === 'duo_rain_argue') { show(droppedUmb); }
      else if (action === 'duo_turn_off_light') { const off = lt >= 0.65 ? 0 : 1; lampBulb.material.emissiveIntensity = off * 1.6; lampLight.intensity = off * 12; show(turnOffLight); }
      else if (action === 'duo_pull_train') { tDoor.position.set(ax - 0.55, sy + 1.05, Math.min(1, Math.max(0, (lt - 1.1) / 0.9)) * 0.45); tDoor.visible = true; }
      else if (action === 'duo_walk_gate') { gateP.rotation.y = Math.min(1, Math.max(0, (lt - 0.3) / 1.0)) * 1.15; show(walkGate); }
      else if (action === 'duo_stairs_rest') show(stairs);
      else if (action === 'duo_release_balloon') { const r = Math.max(0, lt - 0.6) * 1.3; b1.position.y = 1.6 + r; b2.position.y = 1.6 + r * 0.92; show(balloons); }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
