import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import type { VClipStageAnchors } from '../../sim/vclip/pluginTypes.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface DuoBatch3PropsHost {
  update: (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number) => boolean;
  dispose: () => void;
}

function buildCampfireKit(): { group: THREE.Group; flames: THREE.Mesh[]; light: THREE.PointLight } {
  const group = new THREE.Group();
  const logMat = new THREE.MeshStandardMaterial({ color: '#451a03', roughness: 0.9 });
  for (let i = 0; i < 4; i++) {
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.06, 0.62, 8), logMat);
    log.rotation.z = Math.PI * 0.5;
    log.rotation.y = (i / 4) * Math.PI;
    log.position.y = 0.06;
    group.add(log);
  }
  const stoneMat = new THREE.MeshStandardMaterial({ color: '#64748b', roughness: 0.92 });
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.08, 0), stoneMat);
    st.position.set(Math.cos(a) * 0.36, 0.05, Math.sin(a) * 0.36);
    group.add(st);
  }
  const f1 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), new THREE.MeshBasicMaterial({ color: '#f97316', transparent: true, opacity: 0.88 }));
  f1.position.y = 0.28;
  const f2 = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.34, 8), new THREE.MeshBasicMaterial({ color: '#fde047', transparent: true, opacity: 0.92 }));
  f2.position.y = 0.24;
  const light = new THREE.PointLight('#fb923c', 6, 7.5);
  light.position.y = 0.58;
  group.add(f1, f2, light);
  return { group, flames: [f1, f2], light };
}

function buildBouquet(): THREE.Group {
  const g = new THREE.Group();
  const wrap = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.32, 10), new THREE.MeshStandardMaterial({ color: '#fef3c7', roughness: 0.65, emissive: '#fde68a', emissiveIntensity: 0.12 }));
  wrap.rotation.x = Math.PI; wrap.position.y = -0.04;
  const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.018, 8, 14), new THREE.MeshStandardMaterial({ color: '#e11d48', roughness: 0.45, emissive: '#be123c', emissiveIntensity: 0.25 }));
  ribbon.rotation.x = Math.PI * 0.5; ribbon.position.y = -0.02;
  const colors = ['#fb7185', '#f472b6', '#fbbf24', '#c084fc', '#fda4af', '#f43f5e'];
  colors.forEach((hex, i) => {
    const a = (i / colors.length) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.072, 8, 6), new THREE.MeshStandardMaterial({ color: hex, roughness: 0.38, emissive: hex, emissiveIntensity: 0.34 }));
    b.position.set(Math.cos(a) * 0.088, 0.13 + (i % 2) * 0.032, Math.sin(a) * 0.088);
    g.add(b);
  });
  const topBloom = new THREE.Mesh(new THREE.SphereGeometry(0.074, 8, 6), new THREE.MeshStandardMaterial({ color: '#fde047', roughness: 0.38, emissive: '#facc15', emissiveIntensity: 0.3 }));
  topBloom.position.y = 0.19;
  g.add(wrap, ribbon, topBloom);
  g.scale.setScalar(1.38);
  return g;
}

function buildStarGlints(): { group: THREE.Group; stars: THREE.Mesh[] } {
  const group = new THREE.Group();
  const stars = Array.from({ length: 14 }, (_, i) => {
    const s = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.055 + (i % 3) * 0.02, 0),
      new THREE.MeshBasicMaterial({ color: i % 3 === 0 ? '#fde68a' : '#e0f2fe', transparent: true, opacity: 0.9 }),
    );
    const a = (i / 14) * Math.PI * 2;
    s.position.set(-1.6 + Math.cos(a) * 1.4, 3.0 + (i % 4) * 0.35, -0.35 + Math.sin(a) * 1.8);
    group.add(s);
    return s;
  });
  return { group, stars };
}

/**
 * Modular Batch 3 duo-memory prop bundle: duo_campfire, duo_give_flower, duo_stargaze.
 */
export function createDuoBatch3Props(root: THREE.Group): DuoBatch3PropsHost {
  const camp = buildCampfireKit();
  const bouquet = buildBouquet();
  const stars = buildStarGlints();
  root.add(camp.group, bouquet, stars.group);

  const update = (action: VClipAction, sitX: number, anchors: VClipStageAnchors, timeSec: number, lt: number): boolean => {
    camp.group.visible = false;
    bouquet.visible = false;
    stars.group.visible = false;
    const sy = anchors.sidewalkY;
    const ax = anchors.actorOrigin.x;

    if (action === 'duo_campfire') {
      const f = 0.86 + Math.sin(timeSec * 12) * 0.14 + Math.cos(timeSec * 7.5) * 0.08;
      camp.group.visible = true;
      camp.group.position.set(ax, sy, 0);
      camp.flames[0].scale.set(0.95 + Math.sin(timeSec * 9) * 0.08, f, 0.95);
      camp.flames[1].scale.set(0.9, f * 1.12, 0.9);
      camp.light.intensity = 5.5 + Math.sin(timeSec * 14) * 1.6;
      return true;
    }
    if (action === 'duo_give_flower') {
      // One-shot bouquet handoff from boy (-0.42) to girl (+0.42), camera-side clear of torsos
      const pass = Math.min(1, Math.max(0, (lt - 0.45) / 1.15));
      bouquet.visible = true;
      bouquet.position.set(ax - 0.24, sy + 1.14 + Math.sin(pass * Math.PI) * 0.12, -0.18 + pass * 0.36);
      bouquet.rotation.set(0.24 - pass * 0.14, timeSec * 0.4, 0.18);
      return true;
    }
    if (action === 'duo_stargaze') {
      stars.group.visible = true;
      stars.group.position.set(sitX, sy, 0);
      stars.stars.forEach((s, i) => {
        const twinkle = 0.45 + 0.55 * Math.abs(Math.sin(timeSec * (1.8 + (i % 4) * 0.5) + i * 1.3));
        s.scale.setScalar(twinkle);
      });
      return true;
    }
    return false;
  };

  return {
    update,
    dispose: () => {
      disposeObject3D(camp.group);
      disposeObject3D(bouquet);
      disposeObject3D(stars.group);
    },
  };
}
