import * as THREE from 'three';
import type { TourMomentSpec } from '../../sim/tourMoments/index.ts';
import { makeBatch1BannerTex, type Batch1PropHandle } from './batch1StageProps.ts';
import { disposeStageOnly, mountQuizActor } from './quizModelHelper.ts';

export function buildShadowStopProp(spec: TourMomentSpec): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_shadow_stop';
  const textures: THREE.CanvasTexture[] = [];
  const stage = new THREE.Group();
  stage.position.set(-5.6, 0, 0);

  const deck = new THREE.Mesh(
    new THREE.CylinderGeometry(3.0, 3.4, 0.52, 28),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.42, metalness: 0.3 }),
  );
  deck.position.y = 0.26;
  deck.receiveShadow = true;
  stage.add(deck);

  const deckRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.98, 0.11, 10, 36),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', fog: false }),
  );
  deckRing.rotation.x = Math.PI / 2;
  deckRing.position.y = 0.53;
  stage.add(deckRing);

  // High-contrast golden-rimmed bright disc behind silhouette so real 3D outline pops clearly
  const halo = new THREE.Mesh(
    new THREE.CircleGeometry(3.25, 36),
    new THREE.MeshBasicMaterial({ color: '#fef9c3', side: THREE.DoubleSide, fog: false }),
  );
  halo.position.set(0, 3.05, -2.35);
  stage.add(halo);

  const rim = new THREE.Mesh(
    new THREE.RingGeometry(3.22, 3.5, 36),
    new THREE.MeshBasicMaterial({ color: '#f59e0b', side: THREE.DoubleSide, fog: false }),
  );
  rim.position.set(0, 3.05, -2.33);
  stage.add(rim);

  const stageKey = new THREE.PointLight('#ffffff', 8, 22, 1.4);
  stageKey.position.set(2.5, 6.0, 4.8);
  stage.add(stageKey);

  const silhouetteMat = new THREE.MeshBasicMaterial({ color: '#06090f', fog: false });
  const actor = mountQuizActor(spec, 4.5, true, silhouetteMat);
  actor.mount.position.set(0, 0.55, 0);
  // Start near 3/4 side profile so horns/ears/trunk/legs/wheels read unmistakably
  actor.mount.rotation.y = Math.PI * 0.55;
  stage.add(actor.mount);
  group.add(stage);

  let isSilhouette = true;
  const stageOwned = [deck, deckRing, halo, rim];

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const revealed = phase === 'shadow_reveal' || completed;
      const wantSil = !revealed;
      if (isSilhouette !== wantSil) {
        isSilhouette = wantSil;
        actor.customStand?.setSilhouetteMode(wantSil);
        actor.savedMaterials.forEach((origMat, mesh) => {
          mesh.material = wantSil ? silhouetteMat : origMat;
        });
      }
      if (actor.rig?.propellers.length) {
        const spin = dt * (wantSil ? 6 : 16);
        for (const p of actor.rig.propellers) p.rotation.y += spin;
      }
      if (actor.rig?.mixer) actor.rig.mixer.update(dt);

      // Gentle 3/4 presentation wobble while silhouetted, proud turntable spin on reveal
      actor.mount.rotation.y = revealed
        ? clockSec * 1.15 + Math.PI * 0.55
        : Math.PI * 0.55 + Math.sin(clockSec * 1.25) * 0.42;
      actor.mount.position.y = 0.55 + (revealed ? Math.abs(Math.sin(clockSec * 5.0)) * 0.22 : 0);

      (halo.material as THREE.MeshBasicMaterial).color.set(revealed ? '#ecfdf5' : '#fef9c3');
      (halo.material as THREE.MeshBasicMaterial).opacity = revealed ? 0.78 : 1.0;
      (halo.material as THREE.MeshBasicMaterial).transparent = revealed;
      (rim.material as THREE.MeshBasicMaterial).color.set(revealed ? '#34d399' : '#f59e0b');
      (deckRing.material as THREE.MeshBasicMaterial).color.set(revealed ? '#34d399' : '#f59e0b');
      stageKey.intensity = revealed ? 34 : 8;
    },
    dispose: () => {
      disposeStageOnly(group, textures, actor, stageOwned);
      silhouetteMat.dispose();
    },
  };
}

export function buildSoundMysteryProp(spec: TourMomentSpec): Batch1PropHandle {
  const group = new THREE.Group();
  group.name = 'tour_moment_sound_mystery';
  const textures: THREE.CanvasTexture[] = [];
  const qTex = makeBatch1BannerTex('?  ?  ?', '#fbbf24', '#0f172a');
  textures.push(qTex);

  const booth = new THREE.Group();
  booth.position.set(5.6, 0, 0);

  const crateBody = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 2.35, 3.2),
    new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.38, metalness: 0.25 }),
  );
  crateBody.position.y = 1.175;
  crateBody.castShadow = true;
  booth.add(crateBody);

  const faceMat = new THREE.MeshBasicMaterial({ map: qTex });
  for (let i = 0; i < 4; i += 1) {
    const f = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 0.9), faceMat);
    const ang = (i * Math.PI) / 2;
    f.position.set(Math.sin(ang) * 1.63, 0, Math.cos(ang) * 1.63);
    f.rotation.y = ang;
    crateBody.add(f);
  }

  const lidGroup = new THREE.Group();
  lidGroup.position.set(0, 2.38, 0);
  const lid = new THREE.Mesh(
    new THREE.BoxGeometry(3.5, 0.44, 3.5),
    new THREE.MeshStandardMaterial({ color: '#f59e0b', roughness: 0.32, metalness: 0.35 }),
  );
  lid.position.y = 0.22;
  lid.castShadow = true;
  lidGroup.add(lid);
  const lidTrim = new THREE.Mesh(
    new THREE.BoxGeometry(3.58, 0.14, 0.55),
    new THREE.MeshStandardMaterial({ color: '#fef08a', emissive: '#f59e0b', emissiveIntensity: 0.4 }),
  );
  lidTrim.position.y = 0.46;
  lidGroup.add(lidTrim);
  booth.add(lidGroup);

  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(2.25, 0.14, 10, 32),
    new THREE.MeshBasicMaterial({ color: '#fcd34d', transparent: true, opacity: 0.88, fog: false }),
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 3.25;
  booth.add(ring);

  const revealLight = new THREE.PointLight('#ffffff', 0, 20, 1.4);
  revealLight.position.set(2.2, 5.8, 4.4);
  booth.add(revealLight);

  // Real 3D model (e.g. lion / cow / police_car) hidden inside the crate, pops out on sound_reveal!
  const dummySilMat = new THREE.MeshBasicMaterial({ color: '#06090f', fog: false });
  const actor = mountQuizActor(spec, 4.2, false, dummySilMat);
  actor.mount.visible = false;
  actor.mount.scale.setScalar(0.01);
  actor.mount.position.set(0, 0.45, 0);
  booth.add(actor.mount);

  group.add(booth);

  let revealProg = 0;
  const stageOwned = [crateBody, lidGroup, ring];

  return {
    group,
    update: (clockSec, phase, completed, dt) => {
      const revealed = phase === 'sound_reveal' || completed;
      const pulsing = phase === 'sound_countdown';
      const targetProg = revealed ? 1 : 0;
      const step = Math.min(1, Math.max(0.02, dt) * 2.1);
      revealProg += (targetProg - revealProg) * Math.min(1, step * 2.5);
      if (Math.abs(targetProg - revealProg) < 0.004) revealProg = targetProg;

      // Ease-out overshoot for exciting jack-in-the-box reveal
      const t = revealProg;
      const pop = t <= 0 ? 0 : 1 + Math.sin(t * Math.PI) * 0.16 * (1 - t);
      const lift = 1 - Math.pow(1 - t, 3);

      // Shake crate eagerly while sound clue plays during countdown
      const shake = pulsing ? Math.sin(clockSec * 28) * 0.08 : 0;
      crateBody.rotation.z = shake;
      crateBody.scale.y = 1 - lift * 0.64;
      crateBody.position.y = 1.175 * crateBody.scale.y;

      lidGroup.position.set(0, 2.38 + lift * 0.55, -lift * 2.95);
      lidGroup.rotation.set(-lift * 2.25, 0, shake * 0.8);

      const sRing = pulsing ? 1 + Math.sin(clockSec * 12) * 0.2 : 1 + lift * 0.16;
      ring.scale.setScalar(sRing);
      ring.position.y = pulsing
        ? 3.25 + Math.abs(Math.sin(clockSec * 6.5)) * 0.75
        : 0.42 + (1 - lift) * 2.8;
      (ring.material as THREE.MeshBasicMaterial).color.set(revealed ? '#34d399' : '#fcd34d');

      const showActor = revealProg > 0.04;
      actor.mount.visible = showActor;
      if (showActor) {
        const s = Math.max(0.01, lift * pop);
        actor.mount.scale.setScalar(s);
        actor.mount.position.y = 0.45 + lift * 0.48 + (revealed ? Math.abs(Math.sin(clockSec * 4.5)) * 0.14 : 0);
        // Proud front 3/4 view toward approaching vehicle (+Z) with gentle oscillating spin
        actor.mount.rotation.y = Math.PI * 0.28 + Math.sin(clockSec * 1.15) * 0.68;
        if (actor.rig?.propellers.length) {
          for (const p of actor.rig.propellers) p.rotation.y += dt * 16;
        }
        if (actor.rig?.mixer) actor.rig.mixer.update(dt);
      }
      revealLight.intensity = revealed ? 34 : 0;
    },
    dispose: () => {
      disposeStageOnly(group, textures, actor, stageOwned);
      dummySilMat.dispose();
    },
  };
}
