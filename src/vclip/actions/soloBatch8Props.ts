import * as THREE from 'three';
import type { VClipAction } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloBatch8PropsHost {
  update: (action: VClipAction, timeSec: number, lt: number, propColor: string | undefined) => boolean;
  dispose: () => void;
}

function buildGateKit() {
  const group = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.6 });
  const gateMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.45, roughness: 0.5 });
  const postL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.45, 0.14), postMat);
  postL.position.set(-0.62, 0.72, 0.56);
  const postR = postL.clone(); postR.position.x = 0.62;
  const pivot = new THREE.Group();
  pivot.position.set(-0.56, 0, 0.56);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.12, 1.15, 0.06), gateMat);
  panel.position.set(0.56, 0.65, 0);
  pivot.add(panel);
  group.add(postL, postR, pivot);
  return { group, pivot, gateMat };
}

function buildFogWindowKit() {
  const group = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.65 });
  const fogMat = new THREE.MeshBasicMaterial({ color: '#cbd5e1', transparent: true, opacity: 0.72, side: THREE.DoubleSide });
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.3), fogMat);
  pane.position.set(0, 1.35, 0.46);
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.09, 0.1), frameMat); top.position.set(0, 2.0, 0.46);
  const bot = top.clone(); bot.position.y = 0.7;
  group.add(pane, top, bot);
  return { group, fogMat };
}

function buildLampDeskKit() {
  const group = new THREE.Group();
  const desk = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.06, 0.52), new THREE.MeshStandardMaterial({ color: '#4a2f1d', roughness: 0.78 }));
  desk.position.set(0, 0.76, 0.46);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 8), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6 }));
  stem.position.set(0.24, 0.96, 0.46);
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#fef3c7', emissive: '#f59e0b', emissiveIntensity: 0 });
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.16, 12), shadeMat);
  shade.position.set(0.24, 1.18, 0.46);
  const light = new THREE.PointLight('#fbbf24', 0, 8);
  light.position.set(0.24, 1.15, 0.46);
  group.add(desk, stem, shade, light);
  return { group, shadeMat, light };
}

function buildTunnelArchKit() {
  const group = new THREE.Group();
  const archMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.85 });
  const pillarL = new THREE.Mesh(new THREE.BoxGeometry(0.55, 3.2, 2.2), archMat); pillarL.position.set(-1.55, 1.6, -1.1);
  const pillarR = pillarL.clone(); pillarR.position.x = 1.55;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(3.65, 0.7, 2.2), archMat); beam.position.set(0, 3.05, -1.1);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 2.85), new THREE.MeshBasicMaterial({ color: '#fef9c3', transparent: true, opacity: 0.38, side: THREE.DoubleSide }));
  glow.position.set(0, 1.45, 0.02);
  group.add(pillarL, pillarR, beam, glow);
  return { group };
}

/**
 * Fase 8 Batch 8 solo prop bundle: open_gate, wipe_fog_window, turn_on_desk_lamp, exit_tunnel_light.
 */
export function createSoloBatch8Props(root: THREE.Group): SoloBatch8PropsHost {
  const gate = buildGateKit();
  const fogWin = buildFogWindowKit();
  const lamp = buildLampDeskKit();
  const tunnel = buildTunnelArchKit();
  const objs: THREE.Object3D[] = [gate.group, fogWin.group, lamp.group, tunnel.group];
  root.add(...objs);

  const update = (action: VClipAction, _timeSec: number, lt: number, propColor: string | undefined): boolean => {
    for (const o of objs) o.visible = false;
    if (action === 'open_gate') {
      gate.gateMat.color.set(propColor || '#64748b');
      const open = Math.min(1, Math.max(0, (lt - 0.25) / 1.15));
      gate.pivot.rotation.y = open * 1.18;
      gate.group.visible = true;
      return true;
    }
    if (action === 'wipe_fog_window') {
      const clear = Math.min(1, Math.max(0, (lt - 0.25) / 1.25));
      fogWin.fogMat.opacity = 0.72 - clear * 0.56;
      fogWin.group.visible = true;
      return true;
    }
    if (action === 'turn_on_desk_lamp') {
      const on = lt >= 0.65 ? Math.min(1, (lt - 0.65) / 0.25) : 0;
      lamp.shadeMat.emissiveIntensity = on * 2.4;
      lamp.light.intensity = on * 16;
      lamp.group.visible = true;
      return true;
    }
    if (action === 'exit_tunnel_light') {
      tunnel.group.visible = true;
      return true;
    }
    return false;
  };

  return { update, dispose: () => { objs.forEach(disposeObject3D); } };
}
