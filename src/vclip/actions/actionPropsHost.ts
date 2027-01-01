import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { createGuitarProp } from '../props/guitar/index.ts';
import { createUmbrellaProp } from '../props/umbrella/index.ts';
import { createSoloBatch3Props } from './soloBatch3Props.ts';
import { createSoloBatch4Props } from './soloBatch4Props.ts';
import { createSoloBatch5Props } from './soloBatch5Props.ts';
import { createSoloBatch6Props } from './soloBatch6Props.ts';
import { createSoloBatch7Props } from './soloBatch7Props.ts';
import { createSoloBatch8Props } from './soloBatch8Props.ts';
import { createSoloBatch9Props } from './soloBatch9Props.ts';
import { createSoloBatch10Props } from './soloBatch10Props.ts';
import { createSoloClubProps } from './soloClubProps.ts';
import { createSoloStageProps } from './soloStageProps.ts';
import { createSoloInstrumentProps } from './soloInstrumentProps.ts';
import type { VClipAudioBandsFrame } from '../../sim/vclip/types.ts';

export interface VClipActionPropsHost {
  update: (
    action: VClipAction, actorPos: THREE.Vector3, actorRotY: number, timeSec: number,
    visible: boolean, localSec?: number, propColor?: string, handWorldPos?: THREE.Vector3,
    carColor?: string, bands?: VClipAudioBandsFrame, beat?: number,
  ) => void;
  dispose: () => void;
}

const _localHand = new THREE.Vector3();

function buildLetterMesh(): THREE.Group {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.30, 0.012),
    new THREE.MeshStandardMaterial({ color: '#f8f0dc', roughness: 0.85, emissive: '#fde68a', emissiveIntensity: 0.08 }),
  );
  const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.016, 10), new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.55 }));
  seal.rotation.x = Math.PI * 0.5; seal.position.set(0, -0.02, 0.01);
  g.add(paper, seal);
  return g;
}

function buildDeskKit(): { group: THREE.Group; pen: THREE.Mesh } {
  const group = new THREE.Group();
  const deskMat = new THREE.MeshStandardMaterial({ color: '#5c3d28', roughness: 0.72 });
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.42), deskMat);
  top.position.set(0, 0.72, 0.42);
  const legGeo = new THREE.BoxGeometry(0.04, 0.72, 0.04);
  for (const [lx, lz] of [[-0.32, 0.25], [0.32, 0.25], [-0.32, 0.58], [0.32, 0.58]]) {
    const leg = new THREE.Mesh(legGeo, deskMat); leg.position.set(lx, 0.36, lz); group.add(leg);
  }
  const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.008, 0.30), new THREE.MeshStandardMaterial({ color: '#fdf6e3', roughness: 0.85 }));
  sheet.position.set(0, 0.748, 0.42);
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.005, 0.16, 8), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.4 }));
  pen.rotation.x = -0.5; pen.position.set(0.04, 0.81, 0.40);
  group.add(top, sheet, pen);
  return { group, pen };
}

function makeFlowerBloom(petalColor: string, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.013, 0.40, 8), new THREE.MeshStandardMaterial({ color: '#166534', roughness: 0.75 }));
  stem.position.y = 0.20;
  const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 6), new THREE.MeshStandardMaterial({ color: '#22c55e', roughness: 0.7 }));
  leaf.scale.set(1.5, 0.25, 0.7); leaf.position.set(0.045, 0.18, 0); leaf.rotation.z = 0.4;
  const petalMat = new THREE.MeshStandardMaterial({ color: petalColor, roughness: 0.42, emissive: petalColor, emissiveIntensity: 0.16 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 6), petalMat);
    p.scale.set(1.25, 0.42, 0.85); p.position.set(Math.cos(a) * 0.068, 0.41, Math.sin(a) * 0.068);
    g.add(p);
  }
  const center = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.55 }));
  center.position.y = 0.42;
  g.add(stem, leaf, center); g.scale.setScalar(scale);
  return g;
}

function buildFlowerPatch(): THREE.Group {
  const patch = new THREE.Group();
  const mound = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.36, 0.08, 12), new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.88 }));
  mound.position.y = 0.04; patch.add(mound);
  const spots: [number, number, string, number][] = [
    [-0.14, -0.05, '#f472b6', 0.85], [0.14, -0.08, '#fbbf24', 0.78],
    [-0.06, 0.13, '#fb7185', 0.92], [0.15, 0.11, '#c084fc', 0.8],
  ];
  for (const [x, z, col, sc] of spots) {
    const b = makeFlowerBloom(col, sc); b.position.set(x, 0.055, z); b.rotation.set(z * 0.6, x * 2, -x * 0.5); patch.add(b);
  }
  patch.position.set(0.22, 0, 0.62);
  return patch;
}

function buildCoffeeKit(): { group: THREE.Group; steam: THREE.Mesh[] } {
  const group = new THREE.Group();
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.045, 0.11, 12), new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 }));
  const coffee = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 12), new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.25 }));
  coffee.position.y = 0.05;
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.36, depthWrite: false });
  const steam = [0, 1, 2].map(() => { const s = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), steamMat); group.add(s); return s; });
  group.add(body, coffee);
  return { group, steam };
}

function buildSuitcaseKit(): { group: THREE.Group; lid: THREE.Mesh } {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.55, metalness: 0.12 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.38), caseMat); base.position.set(0.08, 0.08, 0.48);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.38), caseMat); lid.position.set(0.08, 0.2, 0.30);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.04, 0.04), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.6 }));
  handle.position.set(0.08, 0.12, 0.68);
  group.add(base, lid, handle);
  return { group, lid };
}

/**
 * Disposable 3D prop overlay host for solo-memory action plugins.
 * All one-shot actions (pick_flower, smash_guitar, drop_umbrella, pack_suitcase) run ONCE per localSec.
 */
export function createActionPropsHost(scene: THREE.Scene): VClipActionPropsHost {
  const root = new THREE.Group(); root.visible = false; scene.add(root);
  const desk = buildDeskKit(); const letter = buildLetterMesh();
  const flowerPatch = buildFlowerPatch(); const flower = makeFlowerBloom('#fb7185', 1.15);
  const coffee = buildCoffeeKit(); const suitcase = buildSuitcaseKit();
  const guitar = createGuitarProp('#b45309'); const umbrella = createUmbrellaProp('#93c5fd');
  const all = [desk.group, letter, flowerPatch, flower, coffee.group, suitcase.group, guitar.group, umbrella.group];
  root.add(...all);
  const batch3 = createSoloBatch3Props(root);
  const batch4 = createSoloBatch4Props(root);
  const batch5 = createSoloBatch5Props(root);
  const batch6 = createSoloBatch6Props(root);
  const batch7 = createSoloBatch7Props(root);
  const batch8 = createSoloBatch8Props(root);
  const batch9 = createSoloBatch9Props(root);
  const batch10 = createSoloBatch10Props(root);
  const club = createSoloClubProps(root);
  const stage = createSoloStageProps(root);
  const inst = createSoloInstrumentProps(root);

  const update = (
    action: VClipAction, actorPos: THREE.Vector3, actorRotY: number, timeSec: number,
    visible: boolean, localSec?: number, propColor?: string, handWorldPos?: THREE.Vector3,
    carColor?: string, bands?: VClipAudioBandsFrame, beat = 0,
  ) => {
    for (const obj of all) obj.visible = false;
    root.visible = visible; if (!visible) return;
    root.position.copy(actorPos); root.rotation.set(0, actorRotY, 0); root.updateMatrixWorld(true);
    const lt = Math.max(0, localSec ?? timeSec);
    const hasHand = Boolean(handWorldPos);
    if (handWorldPos) root.worldToLocal(_localHand.copy(handWorldPos));

    if (action === 'write_letter') {
      desk.group.visible = true;
      desk.pen.position.x = -0.05 + Math.sin(timeSec * 1.45) * 0.06;
      desk.pen.rotation.z = Math.sin(timeSec * 8.4) * 0.18;
    } else if (action === 'read_letter') {
      letter.visible = true;
      letter.position.set(0, 1.18 + Math.sin(timeSec * 1.9) * 0.014, 0.36);
      letter.rotation.set(-0.35, Math.sin(timeSec * 1.15) * 0.08, 0);
    } else if (action === 'pick_flower') {
      flowerPatch.visible = true; flower.visible = true;
      if (lt < 0.85) {
        flower.position.set(0.14, 0.08, 0.44); flower.rotation.set(0.08, 0, -0.08);
      } else if (hasHand) {
        flower.position.set(_localHand.x, _localHand.y - 0.12, _localHand.z + 0.04);
        flower.rotation.set(0.28 + Math.sin(timeSec * 1.1) * 0.05, timeSec * 0.18, -0.18);
      } else {
        const lift = Math.min(1, (lt - 0.85) / 0.8);
        flower.position.set(0.16, 0.25 + lift * 0.82, 0.42 - lift * 0.1); flower.rotation.set(0.22, timeSec * 0.18, -0.18);
      }
    } else if (action === 'sip_coffee') {
      const sip = Math.max(0, Math.sin(timeSec * 1.15 - 0.8));
      coffee.group.visible = true;
      if (hasHand) coffee.group.position.set(_localHand.x, _localHand.y, _localHand.z + 0.04);
      else coffee.group.position.set(0.12, 0.96 + sip * 0.24, 0.34 - sip * 0.12);
      coffee.steam.forEach((s, i) => {
        const p = (timeSec * 0.75 + i * 0.33) % 1;
        s.position.set(Math.sin(p * 6 + i) * 0.025, 0.07 + p * 0.18, 0); s.scale.setScalar(0.7 + p * 1.1);
      });
    } else if (action === 'smash_guitar') {
      guitar.setColor(propColor || '#b45309'); guitar.group.visible = true;
      if (lt < 0.65) {
        const raise = Math.sin((lt / 0.65) * Math.PI * 0.5);
        guitar.group.position.set(0.06, 1.05 + raise * 0.88, 0.38 - raise * 0.08);
        guitar.group.rotation.set(0.25, 0.2, -0.4 + raise * 1.2);
      } else if (lt < 0.92) {
        const slam = (lt - 0.65) / 0.27;
        guitar.group.position.set(0.06, 1.93 - slam * 1.85, 0.30 + slam * 0.28);
        guitar.group.rotation.set(0.25 + slam * 1.28, 0.2, 0.8 + slam * 0.65);
      } else {
        const bounce = lt < 1.12 ? Math.abs(Math.sin(((lt - 0.92) / 0.2) * Math.PI)) * 0.08 : 0;
        guitar.group.position.set(0.10, 0.07 + bounce, 0.58);
        guitar.group.rotation.set(Math.PI * 0.5, 0.35, 1.38);
      }
    } else if (action === 'drop_umbrella') {
      umbrella.setColor(propColor || '#93c5fd'); umbrella.group.visible = true;
      if (lt < 0.55) {
        if (hasHand) umbrella.group.position.copy(_localHand); else umbrella.group.position.set(0.32, 1.02, 0.22);
        umbrella.group.rotation.set(0.22, 0, -0.14);
      } else {
        const fall = Math.min(1, (lt - 0.55) / 0.45); const eased = fall * fall;
        const bounce = lt >= 1.0 && lt < 1.22 ? Math.sin(((lt - 1.0) / 0.22) * Math.PI) * 0.06 : 0;
        umbrella.group.position.set(0.32 + eased * 0.28, Math.max(0.14, 1.02 - eased * 0.88) + bounce, 0.22 + eased * 0.22);
        umbrella.group.rotation.set(0.22 + eased * 1.32, 0.15 * eased, -0.14 - eased * 1.08);
      }
    } else if (action === 'pack_suitcase') {
      const close = lt < 1.75 ? 0 : Math.min(1, (lt - 1.75) / 0.6);
      suitcase.group.visible = true;
      suitcase.lid.rotation.x = -0.95 * (1 - close);
      suitcase.lid.position.y = 0.2 + (1 - close) * 0.14;
    }
    batch3.update(action, timeSec, lt, propColor, hasHand, _localHand);
    batch4.update(action, timeSec, lt, propColor, hasHand, _localHand);
    batch5.update(action, timeSec, lt, propColor, hasHand, _localHand);
    batch6.update(action, timeSec, lt, propColor, hasHand, _localHand);
    batch7.update(action, timeSec, lt, propColor, hasHand, _localHand);
    batch8.update(action, timeSec, lt, propColor);
    batch9.update(action, timeSec, lt, propColor);
    batch10.update(action, timeSec, lt, propColor);
    club.update(action, timeSec, lt, propColor, carColor, bands, beat);
    stage.update(action, timeSec, lt, propColor, bands, beat);
    inst.update(action, timeSec, lt, propColor, bands, beat);
  };

  return {
    update,
    dispose: () => {
      batch3.dispose(); batch4.dispose(); batch5.dispose(); batch6.dispose(); batch7.dispose(); batch8.dispose();
      batch9.dispose(); batch10.dispose(); club.dispose(); stage.dispose(); inst.dispose();
      guitar.dispose(); umbrella.dispose();
      [desk.group, letter, flowerPatch, flower, coffee.group, suitcase.group].forEach(disposeObject3D);
      scene.remove(root);
    },
  };
}
