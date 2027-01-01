import * as THREE from 'three';
import type { VClipAction, VClipAudioBandsFrame } from '../../sim/vclip/types.ts';
import { disposeObject3D } from '../disposeObject.ts';

export interface SoloInstrumentPropsHost {
  update: (action: VClipAction, t: number, lt: number, propColor?: string, bands?: VClipAudioBandsFrame, beat?: number) => void;
  dispose: () => void;
}

const _c = new THREE.Color();

function makeGuitarAmpKit() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#ef4444', roughness: 0.35, metalness: 0.25 });
  const guitar = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 0.08), bodyMat);
  const neck = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.62, 0.04), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  neck.position.set(0, 0.48, 0);
  guitar.add(body, neck); guitar.position.set(0, 0.94, 0.26); guitar.rotation.set(-0.2, 0.2, 0.72);
  const amp = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.95, 0.44), new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 }));
  amp.position.set(-1.15, 0.48, -0.52);
  const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.14, 0.08, 16), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.35 }));
  cone.rotation.x = Math.PI * 0.5; cone.position.set(-1.15, 0.46, -0.28);
  const led = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.04), new THREE.MeshBasicMaterial({ color: '#facc15' }));
  led.position.set(-1.15, 0.84, -0.29);
  g.add(guitar, amp, cone, led);
  return { group: g, bodyMat, cone, led };
}

function makeDrumSetKit() {
  const g = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: '#1d4ed8', roughness: 0.38, metalness: 0.35 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.7 });
  const cymMat = new THREE.MeshStandardMaterial({ color: '#facc15', metalness: 0.85, roughness: 0.22 });
  const kick = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18), shellMat);
  kick.rotation.x = Math.PI * 0.5; kick.position.set(0, 0.38, 0.68);
  const snare = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), skinMat); snare.position.set(-0.28, 0.76, 0.44);
  const tom = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.16, 14), shellMat); tom.position.set(0.22, 0.88, 0.56);
  const cymL = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.02, 16), cymMat); cymL.position.set(-0.56, 1.18, 0.48);
  const cymR = cymL.clone(); cymR.position.set(0.56, 1.24, 0.52);
  g.add(kick, snare, tom, cymL, cymR);
  return { group: g, kick, snare, cymL, cymR };
}

function makeSynthKit() {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.06, 0.42), new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.5 }));
  stand.position.set(0, 0.86, 0.44);
  const legL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.86, 0.05), new THREE.MeshStandardMaterial({ color: '#334155' }));
  legL.position.set(-0.46, 0.43, 0.44);
  const legR = legL.clone(); legR.position.x = 0.46;
  const keys = Array.from({ length: 12 }, (_, i) => {
    const k = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.04, 0.22), new THREE.MeshBasicMaterial({ color: '#38bdf8' }));
    k.position.set(-0.44 + i * 0.08, 0.91, 0.46); g.add(k); return k;
  });
  g.add(stand, legL, legR);
  return { group: g, keys };
}

function makeCircularEqKit() {
  const g = new THREE.Group();
  const bars = Array.from({ length: 24 }, (_, i) => {
    const a = (i / 24) * Math.PI * 2;
    _c.setHSL(i / 24, 0.92, 0.58);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1, 0.14), new THREE.MeshStandardMaterial({ color: _c.clone(), emissive: _c.clone(), emissiveIntensity: 1.05 }));
    bar.position.set(Math.cos(a) * 1.95, 0.5, Math.sin(a) * 1.95);
    g.add(bar); return bar;
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.15, 2.25, 0.04, 32), new THREE.MeshStandardMaterial({ color: '#090d16', metalness: 0.85, roughness: 0.16 }));
  base.position.y = 0.02;
  g.add(base);
  return { group: g, bars };
}

function makeWaveformKit() {
  const g = new THREE.Group();
  const nodes = Array.from({ length: 28 }, (_, i) => {
    const u = i / 27;
    _c.setHSL(0.54 + u * 0.28, 0.95, 0.62);
    const n = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.16, 0.16), new THREE.MeshBasicMaterial({ color: _c.clone() }));
    n.position.set((u - 0.5) * 8.4, 1.85, -2.8);
    g.add(n); return n;
  });
  return { group: g, nodes };
}

function makeStudioBoothKit() {
  const g = new THREE.Group();
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 1.32, 8), new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.8 }));
  stand.position.set(0, 0.66, 0.36);
  const mic = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12), new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.75 }));
  mic.position.set(0, 1.38, 0.36);
  const pop = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.014, 14), new THREE.MeshStandardMaterial({ color: '#0f172a', transparent: true, opacity: 0.65 }));
  pop.rotation.x = Math.PI * 0.5; pop.position.set(0, 1.38, 0.26);
  const panel = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.56, 0.08), new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.5 }));
  panel.position.set(0, 1.55, -1.25);
  const needles = [-0.36, 0.36].map((nx) => {
    const face = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.32, 0.02), new THREE.MeshBasicMaterial({ color: '#fef3c7' }));
    face.position.set(nx, 1.55, -1.2); g.add(face);
    const pivot = new THREE.Group(); pivot.position.set(nx, 1.42, -1.18);
    const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.22, 0.015), new THREE.MeshBasicMaterial({ color: '#dc2626' }));
    ptr.position.y = 0.11; pivot.add(ptr); g.add(pivot); return pivot;
  });
  g.add(stand, mic, pop, panel);
  return { group: g, needles };
}

export function createSoloInstrumentProps(root: THREE.Group): SoloInstrumentPropsHost {
  const gtr = makeGuitarAmpKit();
  const drm = makeDrumSetKit();
  const syn = makeSynthKit();
  const ring = makeCircularEqKit();
  const wave = makeWaveformKit();
  const booth = makeStudioBoothKit();
  const all = [gtr.group, drm.group, syn.group, ring.group, wave.group, booth.group];
  root.add(...all);

  return {
    update: (action, t, _lt, propColor, bands, beat = 0) => {
      for (const o of all) o.visible = false;
      const b = bands?.bass ?? beat;
      const m = bands?.mid ?? beat;
      const tr = bands?.treble ?? beat;
      const s16 = bands?.spectrum16;

      if (action === 'play_electric_guitar') {
        gtr.group.visible = true;
        gtr.bodyMat.color.set(propColor || '#ef4444');
        gtr.cone.scale.setScalar(1 + b * 0.15);
        gtr.led.scale.x = 0.3 + m * 0.9;
      } else if (action === 'play_drum_set') {
        drm.group.visible = true;
        drm.kick.scale.setScalar(1 + b * 0.14);
        drm.snare.scale.y = 1 + m * 0.35;
        drm.cymL.rotation.z = Math.sin(t * 14) * tr * 0.22;
        drm.cymR.rotation.z = -Math.sin(t * 14) * tr * 0.22;
      } else if (action === 'play_synth_keys') {
        syn.group.visible = true;
        syn.keys.forEach((k, i) => {
          const hit = Math.sin(t * 9.5 + i * 1.15) > (0.55 - m * 0.5);
          (k.material as THREE.MeshBasicMaterial).color.set(hit ? '#f472b6' : i % 2 ? '#e2e8f0' : '#38bdf8');
        });
      } else if (action === 'circular_eq_ring') {
        ring.group.visible = true;
        ring.bars.forEach((bar, i) => {
          const val = s16?.[i % 16] ?? (i % 3 === 0 ? b : i % 3 === 1 ? m : tr);
          const h = Math.max(0.24, val * 2.4);
          bar.scale.y = h; bar.position.y = h * 0.5;
        });
      } else if (action === 'waveform_horizon') {
        wave.group.visible = true;
        wave.nodes.forEach((n, i) => {
          const u = i / 27;
          const v = (s16?.[Math.min(15, Math.floor(u * 16))] ?? m);
          n.position.y = 1.65 + Math.sin(t * 3.8 + i * 0.45) * (0.25 + v * 1.15);
          n.scale.y = 0.8 + v * 2.8;
        });
      } else if (action === 'studio_mic_booth') {
        booth.group.visible = true;
        booth.needles[0].rotation.z = 0.72 - m * 1.35;
        booth.needles[1].rotation.z = 0.72 - Math.min(1, m * 0.75 + tr * 0.35) * 1.35;
      }
    },
    dispose: () => { all.forEach(disposeObject3D); },
  };
}
