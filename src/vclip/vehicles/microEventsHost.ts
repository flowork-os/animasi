import * as THREE from 'three';
import { disposeObject3D } from '../disposeObject.ts';

export interface VClipMicroEventsHost {
  update: (birdFlock01: number, timeSec: number, visible: boolean) => void;
  dispose: () => void;
}

/**
 * Renders subtle once-per-song micro-storyteller moments (a small gliding bird trio
 * sweeping cleanly across the distant skyline during the song's chorus lift).
 */
export function createVClipMicroEventsHost(scene: THREE.Scene): VClipMicroEventsHost {
  const flock = new THREE.Group();
  flock.visible = false;
  const wingMat = new THREE.MeshStandardMaterial({ color: '#0f172a', roughness: 0.75, side: THREE.DoubleSide });
  const birds: { grp: THREE.Group; lWing: THREE.Mesh; rWing: THREE.Mesh; phase: number; ox: number; oy: number; oz: number }[] = [];

  for (let i = 0; i < 5; i++) {
    const grp = new THREE.Group();
    const lGeo = new THREE.PlaneGeometry(0.42, 0.14);
    lGeo.translate(-0.21, 0, 0);
    const rGeo = new THREE.PlaneGeometry(0.42, 0.14);
    rGeo.translate(0.21, 0, 0);
    const lWing = new THREE.Mesh(lGeo, wingMat);
    const rWing = new THREE.Mesh(rGeo, wingMat);
    lWing.rotation.x = -Math.PI * 0.45;
    rWing.rotation.x = -Math.PI * 0.45;
    grp.add(lWing, rWing);
    flock.add(grp);
    birds.push({
      grp, lWing, rWing, phase: i * 1.15,
      ox: (i - 2) * 0.85, oy: Math.abs(i - 2) * 0.25, oz: (i % 2) * 0.65,
    });
  }
  scene.add(flock);

  const update = (birdFlock01: number, timeSec: number, visible: boolean) => {
    const active = visible && birdFlock01 > 0.001 && birdFlock01 < 0.999;
    flock.visible = active;
    if (!active) return;
    const zPos = -22 + birdFlock01 * 44;
    const baseY = 5.4 + Math.sin(birdFlock01 * Math.PI) * 1.2;
    birds.forEach((b) => {
      b.grp.position.set(6.8 + b.ox, baseY + b.oy + Math.sin(timeSec * 3 + b.phase) * 0.16, zPos + b.oz);
      const flap = Math.sin(timeSec * 12 + b.phase) * 0.55;
      b.lWing.rotation.z = flap;
      b.rWing.rotation.z = -flap;
    });
  };

  return { update, dispose: () => { scene.remove(flock); disposeObject3D(flock); } };
}
