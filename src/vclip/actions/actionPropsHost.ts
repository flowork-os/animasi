import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';
import { createGuitarProp } from '../props/guitar/index.ts';
import { createUmbrellaProp } from '../props/umbrella/index.ts';

export interface VClipActionPropsHost {
  update: (action: VClipAction, actorPos: THREE.Vector3, actorRotY: number, timeSec: number, visible: boolean) => void;
  dispose: () => void;
}

function buildLetterMesh(): THREE.Group {
  const g = new THREE.Group();
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.30, 0.012),
    new THREE.MeshStandardMaterial({ color: '#f8f0dc', roughness: 0.85, emissive: '#fde68a', emissiveIntensity: 0.08 }),
  );
  const seal = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.016, 10),
    new THREE.MeshStandardMaterial({ color: '#be123c', roughness: 0.55 }),
  );
  seal.rotation.x = Math.PI * 0.5;
  seal.position.set(0, -0.02, 0.01);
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
    const leg = new THREE.Mesh(legGeo, deskMat);
    leg.position.set(lx, 0.36, lz);
    group.add(leg);
  }
  const sheet = new THREE.Mesh(
    new THREE.BoxGeometry(0.24, 0.008, 0.30),
    new THREE.MeshStandardMaterial({ color: '#fdf6e3', roughness: 0.85 }),
  );
  sheet.position.set(0, 0.748, 0.42);
  const pen = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.005, 0.16, 8),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.35, metalness: 0.4 }),
  );
  pen.rotation.x = -0.5;
  pen.position.set(0.04, 0.81, 0.40);
  group.add(top, sheet, pen);
  return { group, pen };
}

function buildFlowerMesh(): THREE.Group {
  const g = new THREE.Group();
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.009, 0.011, 0.34, 8),
    new THREE.MeshStandardMaterial({ color: '#2e7d32', roughness: 0.75 }),
  );
  const petalMat = new THREE.MeshStandardMaterial({ color: '#fb7185', roughness: 0.5, emissive: '#fda4af', emissiveIntensity: 0.16 });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.036, 8, 6), petalMat);
    p.scale.set(1.2, 0.5, 0.85);
    p.position.set(Math.cos(a) * 0.045, 0.18, Math.sin(a) * 0.045);
    g.add(p);
  }
  const center = new THREE.Mesh(
    new THREE.SphereGeometry(0.03, 8, 6),
    new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.6 }),
  );
  center.position.y = 0.19;
  g.add(stem, center);
  return g;
}

function buildCoffeeKit(): { group: THREE.Group; steam: THREE.Mesh[] } {
  const group = new THREE.Group();
  const mugMat = new THREE.MeshStandardMaterial({ color: '#f1f5f9', roughness: 0.35 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.1, 12), mugMat);
  const coffee = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, 0.012, 12),
    new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.25 }),
  );
  coffee.position.y = 0.046;
  const steamMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.35, depthWrite: false });
  const steam = [0, 1, 2].map(() => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(0.022, 6, 6), steamMat);
    group.add(s);
    return s;
  });
  group.add(body, coffee);
  return { group, steam };
}

function buildSuitcaseKit(): { group: THREE.Group; lid: THREE.Mesh } {
  const group = new THREE.Group();
  const caseMat = new THREE.MeshStandardMaterial({ color: '#7c2d12', roughness: 0.55, metalness: 0.12 });
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.38), caseMat);
  base.position.set(0.08, 0.08, 0.48);
  const lid = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.07, 0.38), caseMat);
  lid.position.set(0.08, 0.2, 0.30);
  const handle = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.04, 0.04),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.4, metalness: 0.6 }),
  );
  handle.position.set(0.08, 0.12, 0.68);
  group.add(base, lid, handle);
  return { group, lid };
}

/**
 * Lightweight, disposable 3D prop overlay host for Fase 3 solo-memory action plugins.
 */
export function createActionPropsHost(scene: THREE.Scene): VClipActionPropsHost {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);

  const desk = buildDeskKit();
  const letter = buildLetterMesh();
  const flower = buildFlowerMesh();
  const coffee = buildCoffeeKit();
  const suitcase = buildSuitcaseKit();
  const guitar = createGuitarProp('#b45309');
  const umbrella = createUmbrellaProp('#93c5fd');

  root.add(desk.group, letter, flower, coffee.group, suitcase.group, guitar.group, umbrella.group);

  const all = [desk.group, letter, flower, coffee.group, suitcase.group, guitar.group, umbrella.group];

  const update = (action: VClipAction, actorPos: THREE.Vector3, actorRotY: number, timeSec: number, visible: boolean) => {
    for (const obj of all) obj.visible = false;
    root.visible = visible;
    if (!visible) return;
    root.position.copy(actorPos);
    root.rotation.set(0, actorRotY, 0);

    if (action === 'write_letter') {
      desk.group.visible = true;
      desk.pen.position.x = -0.05 + Math.sin(timeSec * 1.45) * 0.06;
      desk.pen.rotation.z = Math.sin(timeSec * 8.4) * 0.18;
    } else if (action === 'read_letter') {
      letter.visible = true;
      letter.position.set(0, 1.18 + Math.sin(timeSec * 1.9) * 0.014, 0.36);
      letter.rotation.set(-0.35, Math.sin(timeSec * 1.15) * 0.08, 0);
    } else if (action === 'pick_flower') {
      const cyc = (timeSec * 0.32) % 1;
      const admire = Math.max(0, Math.sin((cyc - 0.35) * Math.PI * 1.4));
      flower.visible = true;
      flower.position.set(0.18, 0.34 + admire * 0.72, 0.38 - admire * 0.08);
      flower.rotation.set(0.2 - admire * 0.3, timeSec * 0.35, -0.15);
    } else if (action === 'sip_coffee') {
      const sip = Math.max(0, Math.sin(timeSec * 1.15 - 0.8));
      coffee.group.visible = true;
      coffee.group.position.set(0.12, 0.96 + sip * 0.24, 0.34 - sip * 0.12);
      coffee.steam.forEach((s, i) => {
        const p = (timeSec * 0.75 + i * 0.33) % 1;
        s.position.set(Math.sin(p * 6 + i) * 0.025, 0.07 + p * 0.18, 0);
        s.scale.setScalar(0.7 + p * 1.1);
      });
    } else if (action === 'smash_guitar') {
      const cyc = (timeSec * 0.65) % 1;
      const raise = cyc < 0.45 ? Math.sin((cyc / 0.45) * Math.PI * 0.5) : cyc < 0.62 ? 1 - (cyc - 0.45) / 0.17 : 0;
      const slam = cyc >= 0.45 && cyc < 0.62 ? (cyc - 0.45) / 0.17 : cyc >= 0.62 ? 1 : 0;
      guitar.group.visible = true;
      guitar.group.position.set(0.05, 1.05 + raise * 0.85 - slam * 0.92, 0.42 + slam * 0.18);
      guitar.group.rotation.set(0.3 + slam * 1.15, 0.2, -0.4 + raise * 1.2 + slam * 0.85);
    } else if (action === 'drop_umbrella') {
      const drop = Math.min(1, (timeSec * 0.42) % 1.4);
      const fall = Math.min(1, Math.max(0, (drop - 0.25) / 0.35));
      umbrella.group.visible = true;
      umbrella.group.position.set(0.32 + fall * 0.22, 1.02 - fall * 0.88, 0.22 + fall * 0.16);
      umbrella.group.rotation.set(0.28 + fall * 1.15, 0, -0.18 - fall * 0.9);
    } else if (action === 'pack_suitcase') {
      const close = 0.5 + 0.5 * Math.cos(timeSec * 0.85);
      suitcase.group.visible = true;
      suitcase.lid.rotation.x = -0.95 * (1 - close);
      suitcase.lid.position.y = 0.2 + (1 - close) * 0.14;
    }
  };

  return {
    update,
    dispose: () => {
      guitar.dispose();
      umbrella.dispose();
      disposeObject3D(desk.group);
      disposeObject3D(letter);
      disposeObject3D(flower);
      disposeObject3D(coffee.group);
      disposeObject3D(suitcase.group);
      scene.remove(root);
    },
  };
}
